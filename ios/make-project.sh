#!/bin/bash
# Writes the Xcode project (it is generated, never committed). The web folder is copied as it is; everything else in App/ is picked up by itself.
set -e; cd "$(dirname "$0")"; mkdir -p GrowMyTree.xcodeproj
# the game itself is built from ../prototype (npm ci there once)
(cd ../prototype && ./build.sh && cp lab.bundle.js ../ios/App/web/game.js && cp ../THIRD-PARTY-NOTICES.md ../ios/App/web/licences.txt) # the licence of three.js asks to go with every copy
cat > GrowMyTree.xcodeproj/project.pbxproj <<'P'
// !$*UTF8*$!
{ archiveVersion = 1; classes = {}; objectVersion = 77; objects = {
A1 = {isa = PBXProject; buildConfigurationList = C1; compatibilityVersion = "Xcode 16.0"; developmentRegion = en; hasScannedForEncodings = 0; knownRegions = (en, de, fr, it, es, ru, "zh-Hans", Base); mainGroup = G1; productRefGroup = G2; projectDirPath = ""; projectRoot = ""; targets = (T1); };
G1 = {isa = PBXGroup; children = (S1, W1, G2); sourceTree = "<group>"; };
G2 = {isa = PBXGroup; children = (F1); name = Products; sourceTree = "<group>"; };
S1 = {isa = PBXFileSystemSynchronizedRootGroup; exceptions = (X1); path = App; sourceTree = "<group>"; };
X1 = {isa = PBXFileSystemSynchronizedBuildFileExceptionSet; membershipExceptions = (Info.plist, web/index.html, web/game.js, web/licences.txt); target = T1; };
W1 = {isa = PBXFileReference; lastKnownFileType = folder; name = web; path = App/web; sourceTree = "<group>"; };
W2 = {isa = PBXBuildFile; fileRef = W1; };
F1 = {isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = GrowMyTree.app; sourceTree = BUILT_PRODUCTS_DIR; };
B1 = {isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; };
B2 = {isa = PBXResourcesBuildPhase; buildActionMask = 2147483647; files = (W2); runOnlyForDeploymentPostprocessing = 0; };
T1 = {isa = PBXNativeTarget; buildConfigurationList = C2; buildPhases = (B1, B2); buildRules = (); dependencies = (); fileSystemSynchronizedGroups = (S1); name = GrowMyTree; productName = GrowMyTree; productReference = F1; productType = "com.apple.product-type.application"; };
D1 = {isa = XCBuildConfiguration; name = Debug; buildSettings = { SDKROOT = iphoneos; ONLY_ACTIVE_ARCH = YES; SWIFT_OPTIMIZATION_LEVEL = "-Onone"; SWIFT_ACTIVE_COMPILATION_CONDITIONS = DEBUG; ENABLE_TESTABILITY = YES; }; };
D2 = {isa = XCBuildConfiguration; name = Release; buildSettings = { SDKROOT = iphoneos; SWIFT_COMPILATION_MODE = wholemodule; DEBUG_INFORMATION_FORMAT = "dwarf-with-dsym"; VALIDATE_PRODUCT = YES; }; };
D3 = {isa = XCBuildConfiguration; name = Debug; buildSettings = {SETTINGS}; };
D4 = {isa = XCBuildConfiguration; name = Release; buildSettings = {SETTINGS}; };
C1 = {isa = XCConfigurationList; buildConfigurations = (D1, D2); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; };
C2 = {isa = XCConfigurationList; buildConfigurations = (D3, D4); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; };
}; rootObject = A1; }
P
S='PRODUCT_NAME = GrowMyTree; PRODUCT_BUNDLE_IDENTIFIER = "app.treeidrew.game"; INFOPLIST_FILE = App/Info.plist; GENERATE_INFOPLIST_FILE = YES; ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon; IPHONEOS_DEPLOYMENT_TARGET = 17.0; TARGETED_DEVICE_FAMILY = "1,2"; SWIFT_VERSION = 5.0; CODE_SIGN_STYLE = Automatic; MARKETING_VERSION = 0.1.0; CURRENT_PROJECT_VERSION = 11; CODE_SIGN_ENTITLEMENTS = App.entitlements;'
sed -i '' "s|{SETTINGS}|{ $S }|" GrowMyTree.xcodeproj/project.pbxproj
