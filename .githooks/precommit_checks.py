#!/usr/bin/env python3
"""Pre-commit checks: secrets, derived artifacts, syntax, conflict markers, oversized files.

Scans only what is *staged*, and within that only *added* lines — so an existing finding elsewhere in
the file doesn't block an unrelated commit, and the scan stays fast on large repos.

Design notes:
  - stdlib only, Python 3.7+. Adopting the kit must not add a runtime dependency.
  - Two-stage secret detection: a high-precision provider pattern, or a generic
    credential-assignment pattern gated on Shannon entropy. Entropy alone is noise; entropy as a
    second stage behind a keyword is what keeps the false-positive rate usable.
  - If `gitleaks` is on PATH it runs *as well*, because its rule set is far larger than this file's.
    It is never required.

Config, all optional, all in .githooks/:
  derived-globs.txt      one glob per line — paths that must never be committed
  secret-allowlist.txt   one regex per line — matched against the offending line; suppresses it

Exit codes are deliberate: 0 = clean, 3 = findings (block the commit). Anything else means *this
script* crashed — the wrapper treats that as fail-open and lets the commit through, because a broken
guardrail must never brick a commit. An uncaught exception exits 1, which is why 1 does not mean
"blocked".
"""

from __future__ import annotations

import fnmatch
import math
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

# Which diff to scan. Empty = the staged diff (pre-commit). Set by --range for CI, so the hook and
# the CI backstop run byte-identical logic instead of two implementations that drift apart.
DIFF_RANGE = ""

MAX_FILE_BYTES = int(os.environ.get("DEV_KIT_MAX_FILE_BYTES", 1_000_000))
ENTROPY_MIN = float(os.environ.get("DEV_KIT_ENTROPY_MIN", 3.6))

# Files whose contents are noise for this scan.
SKIP_PATH = re.compile(
    r"(^|/)(\.git/|node_modules/|vendor/|\.venv/|venv/|dist/|build/|target/|__pycache__/)"
    r"|\.(min\.js|min\.css|map|lock|png|jpe?g|gif|ico|svg|pdf|zip|gz|tgz|bz2|xz|7z|jar|war"
    r"|woff2?|ttf|eot|mp[34]|mov|avi|wasm|so|dylib|dll|exe|bin|class|pyc|o|a)$"
    r"|(^|/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|Cargo\.lock|Gemfile\.lock)$",
    re.IGNORECASE,
)

# --------------------------------------------------------------------------------------
# Secret rules
# --------------------------------------------------------------------------------------

# Stage 1 — provider formats. Documented shapes, near-zero false positives, no entropy gate needed.
PROVIDER_RULES = [
    ("AWS access key id",      r"\b((?:A3T[A-Z0-9]|AKIA|ABIA|ACCA|AGPA|AIDA|AIPA|ANPA|ANVA|AROA|ASIA)[A-Z0-9]{16})\b"),
    ("GitHub token",           r"\b(gh[pousr]_[A-Za-z0-9]{36,255})\b"),
    ("GitHub fine-grained PAT",r"\b(github_pat_[A-Za-z0-9_]{60,255})\b"),
    ("GitLab token",           r"\b(glpat-[A-Za-z0-9_-]{20,})\b"),
    ("Slack token",            r"\b(xox[baprse]-[A-Za-z0-9-]{10,})\b"),
    ("Slack webhook",          r"(https://hooks\.slack\.com/services/T[A-Za-z0-9+/]{8,}/B[A-Za-z0-9+/]{8,}/[A-Za-z0-9+/]{24,})"),
    ("Discord webhook",        r"(https://discord(?:app)?\.com/api/webhooks/\d{17,20}/[A-Za-z0-9_-]{60,})"),
    ("Google API key",         r"\b(AIza[0-9A-Za-z_-]{35})\b"),
    ("Google OAuth secret",    r"\b(GOCSPX-[A-Za-z0-9_-]{28,})\b"),
    ("Stripe key",             r"\b([sr]k_(?:live|test)_[A-Za-z0-9]{20,})\b"),
    ("OpenAI key",             r"\b(sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,})\b"),
    ("Anthropic key",          r"\b(sk-ant-(?:api|admin)\d{2}-[A-Za-z0-9_-]{80,})\b"),
    ("Hugging Face token",     r"\b(hf_[A-Za-z0-9]{30,})\b"),
    ("npm token",              r"\b(npm_[A-Za-z0-9]{36})\b"),
    ("PyPI token",             r"\b(pypi-AgEIcHlwaS5vcmc[A-Za-z0-9_-]{50,})\b"),
    ("SendGrid key",           r"\b(SG\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{40,})\b"),
    ("Twilio SID/key",         r"\b((?:AC|SK)[0-9a-fA-F]{32})\b"),
    ("Telegram bot token",     r"\b(\d{8,10}:AA[A-Za-z0-9_-]{32,})\b"),
    ("Mailgun key",            r"\b(key-[0-9a-f]{32})\b"),
    ("Square token",           r"\b((?:sq0atp|sq0csp|EAAA)[A-Za-z0-9_-]{20,})\b"),
    ("Shopify token",          r"\b(shp(?:at|ca|pa|ss)_[0-9a-fA-F]{32})\b"),
    ("Supabase service key",   r"\b(sbp_[0-9a-f]{40})\b"),
    ("Private key block",      r"(-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----)"),
    ("JWT",                    r"\b(eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b"),
    ("Connection string with password",
                               r"\b((?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp)://[^:\s/]+:[^@\s]{6,}@[^\s\"']+)"),
]
PROVIDER_RULES = [(n, re.compile(p)) for n, p in PROVIDER_RULES]

# Stage 2 — generic assignment. Keyword gate first, entropy second.
GENERIC_RULE = re.compile(
    r"""(?ix)
    \b (
        api[_-]?key | apikey | secret(?:[_-]?key)? | access[_-]?token | auth[_-]?token |
        client[_-]?secret | private[_-]?key | passwd | password | passphrase |
        credential s? | bearer | session[_-]?key | encryption[_-]?key | signing[_-]?key
    ) \b
    \s* [:=] \s*
    ["']? ([A-Za-z0-9+/=_.\-]{16,}) ["']?
    """
)

# Values that look like secrets but are placeholders. Checked before entropy — cheaper and decisive.
PLACEHOLDER = re.compile(
    r"""(?ix)
      # the whole value is a placeholder word
      ^(?: x{3,} | \.{3,} | \*+ | -+ | 0+ | changeme | placeholder | redacted | example | sample
         | dummy | fake | test | none | null | undefined | todo | secret | password
         | your[_-]?\w* | insert[_-]?\w* | my[_-]?(?:secret|key|token|password) )$
      # or it is an interpolation / env lookup rather than a literal
    | ^(?: \$\{ | \{\{ | < | %\( | \$\( | os\.environ | process\.env | ENV\[ | Deno\.env | import\.meta )
      # or a placeholder word appears anywhere inside it
    | (?: example | placeholder | changeme | redacted | xxxxx | not[_-]?a[_-]?real
        | your[_-]?(?:key|token|secret|password) )
      # or it is one character repeated
    | ^(.)\1{7,}$
    """
)

FILENAME_RULES = [
    (re.compile(r"(^|/)\.env(\.|$)(?!.*(example|sample|template|dist))", re.IGNORECASE),
     "a .env file — these hold live credentials; commit .env.example instead"),
    (re.compile(r"(^|/)(id_rsa|id_dsa|id_ecdsa|id_ed25519)$"),
     "an SSH private key"),
    (re.compile(r"\.(pem|pfx|p12|jks|keystore|ppk)$", re.IGNORECASE),
     "a certificate/keystore file"),
    (re.compile(r"(^|/)(credentials|\.netrc|\.pgpass|\.htpasswd)$", re.IGNORECASE),
     "a credentials file"),
    (re.compile(r"(^|/)\.aws/credentials$"),
     "AWS credentials"),
    (re.compile(r"(^|/)(service[-_]?account.*\.json|gcp[-_]?key.*\.json)$", re.IGNORECASE),
     "a GCP service-account key"),
]

WORKFLOW_SCRIPT = re.compile(r"^\.claude/skills/multi-agent-game-build/examples/workflow-(build|design|polish)\.js$")
CONFLICT = re.compile(r"^(<{7}|={7}|>{7})(\s|$)")


# --------------------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------------------

def sh(args):
    try:
        out = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=False)
        return out.stdout.decode("utf-8", "replace")
    except Exception:
        return ""


def entropy(s):
    if not s:
        return 0.0
    counts = {}
    for ch in s:
        counts[ch] = counts.get(ch, 0) + 1
    n = float(len(s))
    return -sum((c / n) * math.log(c / n, 2) for c in counts.values())


def load_lines(name):
    path = os.path.join(HERE, name)
    if not os.path.exists(path):
        return []
    out = []
    with open(path, "r", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            line = line.strip()
            if line and not line.startswith("#"):
                out.append(line)
    return out


def _diff_args():
    return [DIFF_RANGE] if DIFF_RANGE else ["--cached"]


def staged_files():
    raw = sh(["git", "diff"] + _diff_args() + ["--name-only", "--diff-filter=ACMR", "-z"])
    return [p for p in raw.split("\0") if p]


def staged_additions():
    """Yield (path, lineno, text) for every added line in the scanned diff."""
    raw = sh(["git", "diff"] + _diff_args()
             + ["--unified=0", "--no-color", "--diff-filter=ACMR"])
    path, lineno = None, 0
    for line in raw.splitlines():
        if line.startswith("+++ b/"):
            path, lineno = line[6:], 0
        elif line.startswith("@@"):
            m = re.search(r"\+(\d+)", line)
            lineno = int(m.group(1)) if m else 0
        elif line.startswith("+") and not line.startswith("+++"):
            if path and not SKIP_PATH.search(path):
                yield path, lineno, line[1:]
            lineno += 1


def redact(value):
    if len(value) <= 10:
        return value[:2] + "…"
    return "%s…%s" % (value[:4], value[-2:])


# --------------------------------------------------------------------------------------
# checks
# --------------------------------------------------------------------------------------

def check_secrets(findings):
    """Returns the compiled allowlist so check_gitleaks can apply the same suppressions."""
    allow = [re.compile(p) for p in load_lines("secret-allowlist.txt")]

    for path in staged_files():
        for pattern, why in FILENAME_RULES:
            if pattern.search(path):
                findings.append(("SECRET", path, 0, "%s is %s" % (path, why)))
                break

    for path, lineno, text in staged_additions():
        if any(a.search(text) for a in allow):
            continue
        if "dev-kit:allow-secret" in text:
            continue

        hit = None
        for name, pattern in PROVIDER_RULES:
            m = pattern.search(text)
            if m:
                hit = (name, m.group(1))
                break

        if hit is None:
            m = GENERIC_RULE.search(text)
            if m:
                keyword, value = m.group(1), m.group(2)
                if not PLACEHOLDER.search(value) and entropy(value) >= ENTROPY_MIN:
                    hit = ("high-entropy value assigned to '%s'" % keyword, value)

        if hit:
            findings.append(("SECRET", path, lineno,
                             "%s: %s" % (hit[0], redact(hit[1]))))

    return allow


def check_gitleaks(findings, allow):
    """Run gitleaks too, if the developer happens to have it. Never required.

    Its findings go through *this file's* suppression rules — the allowlist, the inline
    `dev-kit:allow-secret` marker, and the placeholder filter. Without that, adding gitleaks to
    your PATH would silently bypass every suppression you had configured, and it has its own
    placeholder false positives — an obvious dummy Stripe test key still reads to it as a
    live token. (Deliberately described rather than quoted: a token-shaped literal in this
    docstring is itself flagged on every full-history scan. See .gitleaksignore.)

    Not run with --redact: the real value is needed to apply the placeholder filter. Anything
    reported is redacted here instead.
    """
    from shutil import which
    if not which("gitleaks"):
        return

    import json
    import tempfile

    fd, report = tempfile.mkstemp(suffix=".json")
    os.close(fd)
    try:
        subprocess.run(
            ["gitleaks", "protect", "--staged", "--no-banner",
             "--report-format", "json", "--report-path", report],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False,
        )
        try:
            with open(report, "r", encoding="utf-8") as fh:
                results = json.load(fh) or []
        except (ValueError, IOError):
            return
    finally:
        try:
            os.unlink(report)
        except OSError:
            pass

    lines = {(p, n): t for p, n, t in staged_additions()}

    for item in results:
        path = item.get("File") or "?"
        lineno = item.get("StartLine") or 0
        secret = item.get("Secret") or ""
        text = lines.get((path, lineno), "")

        if text and (any(a.search(text) for a in allow) or "dev-kit:allow-secret" in text):
            continue
        if secret and PLACEHOLDER.search(secret):
            continue
        # Don't double-report what this file's own rules already flagged.
        if any(f[1] == path and f[2] == lineno for f in findings):
            continue

        findings.append(("SECRET", path, lineno,
                         "gitleaks/%s: %s" % (item.get("RuleID", "?"), redact(secret))))


def check_derived(findings):
    globs = load_lines("derived-globs.txt")
    if not globs:
        return
    for path in staged_files():
        for g in globs:
            if fnmatch.fnmatch(path, g) or fnmatch.fnmatch(path, g.rstrip("/") + "/*") \
               or path.startswith(g.rstrip("*/") + "/"):
                findings.append(("DERIVED", path, 0,
                                 "%s matches derived glob '%s' — build output is regenerated, "
                                 "not committed" % (path, g)))
                break


def check_conflicts(findings):
    for path, lineno, text in staged_additions():
        if CONFLICT.match(text):
            findings.append(("CONFLICT", path, lineno,
                             "unresolved merge-conflict marker: %s" % text[:20]))


def committed_size(path):
    """Size of the blob being committed (index, or the range's tip in --range mode), not the disk copy:
    a file staged and then deleted from disk is still committed (2026-11-16, a 1.4 MB PNG got through)."""
    rev = DIFF_RANGE.split("..")[-1].lstrip(".") if DIFF_RANGE else ""
    out = sh(["git", "cat-file", "-s", "%s:%s" % (rev, path)]).strip()
    return int(out) if out.isdigit() else None


def check_size(findings):
    for path in staged_files():
        size = committed_size(path)
        if size is None:
            continue
        if size > MAX_FILE_BYTES:
            findings.append(("SIZE", path, 0,
                             "%.1f MB exceeds the %.1f MB limit — git keeps every version of it "
                             "forever. Use LFS, a fixture generator, or .gitignore."
                             % (size / 1e6, MAX_FILE_BYTES / 1e6)))


def check_syntax(findings):
    """Parse what we can parse. A file that doesn't parse cannot possibly be correct."""
    from shutil import which
    node = which("node")

    for path in staged_files():
        if not os.path.exists(path) or SKIP_PATH.search(path):
            continue
        if WORKFLOW_SCRIPT.match(path):  # top-level return + export: valid for the Workflow tool, not for node
            continue
        ext = os.path.splitext(path)[1].lower()
        try:
            if ext == ".py":
                with open(path, "rb") as fh:
                    compile(fh.read(), path, "exec")
            elif ext == ".json":
                import json
                with open(path, "r", encoding="utf-8") as fh:
                    json.load(fh)
            elif ext in (".js", ".cjs", ".mjs") and node:
                p = subprocess.run([node, "--check", path],
                                   stdout=subprocess.PIPE, stderr=subprocess.STDOUT, check=False)
                if p.returncode != 0:
                    first = p.stdout.decode("utf-8", "replace").strip().splitlines()
                    raise SyntaxError(first[0] if first else "node --check failed")
        except SyntaxError as exc:
            findings.append(("SYNTAX", path, getattr(exc, "lineno", 0) or 0, str(exc.msg if hasattr(exc, "msg") else exc)))
        except ValueError as exc:  # json
            findings.append(("SYNTAX", path, 0, "invalid JSON: %s" % exc))
        except Exception:
            pass  # unreadable/encoding — not our business to block on


# --------------------------------------------------------------------------------------

HINTS = {
    "SECRET": ("Rotate the credential if it is real — it is already on this machine's disk.\n"
               "  Move it to an env var or a secret manager, commit a .env.example with the key name only.\n"
               "  Genuine false positive: add a narrow regex to .githooks/secret-allowlist.txt,\n"
               "  or append  # dev-kit:allow-secret  to that one line."),
    "DERIVED": "Add it to .gitignore and regenerate it from the build instead.",
    "CONFLICT": "Finish the merge: resolve the hunk, then `git add` the file.",
    "SIZE": "Raise the limit for one commit with DEV_KIT_MAX_FILE_BYTES=<bytes> if it is genuinely needed.",
    "SYNTAX": "Fix the parse error. Committing code that does not parse breaks everyone who pulls.",
}

ORDER = ["SECRET", "CONFLICT", "SYNTAX", "DERIVED", "SIZE"]


def main():
    global DIFF_RANGE

    args = sys.argv[1:]
    if "--range" in args:
        i = args.index("--range")
        if i + 1 < len(args):
            DIFF_RANGE = args[i + 1]

    if os.environ.get("DEV_KIT_SKIP_CHECKS") == "1":
        sys.stderr.write("dev-kit: checks skipped via DEV_KIT_SKIP_CHECKS=1\n")
        return 0

    findings = []
    allow = check_secrets(findings)
    if not DIFF_RANGE:
        check_gitleaks(findings, allow)  # `gitleaks protect --staged` has no range equivalent
    check_derived(findings)
    check_conflicts(findings)
    check_size(findings)
    check_syntax(findings)

    if not findings:
        return 0

    findings.sort(key=lambda f: (ORDER.index(f[0]) if f[0] in ORDER else 99, f[1], f[2]))

    out = sys.stderr
    out.write("\n" + "=" * 74 + "\n")
    out.write("  %s — dev-process-kit found %d issue(s)\n"
              % ("CHECK FAILED" if DIFF_RANGE else "COMMIT BLOCKED", len(findings)))
    out.write("=" * 74 + "\n")

    last = None
    for kind, path, lineno, message in findings:
        if kind != last:
            out.write("\n  %s\n" % kind)
            last = kind
        where = "%s:%d" % (path, lineno) if lineno else path
        out.write("    • %s\n      %s\n" % (where, message))

    out.write("\n")
    for kind in ORDER:
        if any(f[0] == kind for f in findings):
            out.write("  %s → %s\n" % (kind, HINTS[kind]))
    out.write("\n" + "-" * 74 + "\n")
    out.write("  Fix the finding, not the check. Last resort: git commit --no-verify\n")
    out.write("  (this repo has no CI or pre-push check, so nothing after this catches it).\n")
    out.write("-" * 74 + "\n\n")
    return 3


if __name__ == "__main__":
    sys.exit(main())
