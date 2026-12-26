// A complete small world: the example for worldkit.js, and what stands in for a world until its builder has written it.
import { makeWorld, THREE, PIC, pic, crayon, badge, at } from './worldkit.js';
import { makeSky, ridge, tint, C } from './look-kit.js';

export const stubWorld = ({ id, name, sky = [0x3f9ae8, 0xbfe6ff], grass = [0x6fbf4a, 0xa4dc62], css = ['#6fc0f5', '#e2f6ff', '#86cc58'], icon }) =>
  makeWorld({
    id,
    name,
    icon,
    colours: css,
    first: { kind: 'plant' },
    light: { fog: [0x26407c, 0xe8b8a8, 0xcfeefa] },

    *place(kit) {
      const S = makeSky({
        top: [0x0c1a4a, 0x5a74c8, sky[0]],
        mid: [0x2a3f8c, 0xe0a8b8, sky[1]],
        low: [0x4a62b0, 0xffd0a0, 0xf2fbff],
        cloud: [0x40508c, 0xffd8c8, 0xffffff],
        moon: [0.2, 0.22, -1],
        sun: [
          [-0.3, 0.08],
          [-0.26, 0.24],
        ],
        aurora: 0,
      });
      kit.world.add(S.mesh);
      yield;
      const far = [ridge({ y: -0.6, z: -24, h: 6, top: [0x24407c, 0x8a88a0, 0x7cc27a], mist: [0x3a58a0, 0xe0b0a8, 0xc8ecc8], snow: 0, seed: 3 })];
      far.forEach((r) => kit.world.add(r.mesh));
      yield;
      const g = new THREE.PlaneGeometry(70, 50, 70, 50);
      g.rotateX(-Math.PI / 2);
      g.translate(0, 0, -8);
      const hill = (a, b) => 0.16 * Math.sin(a * 0.5 + 1) * Math.cos(b * 0.4) * Math.min(1, Math.max(0, (Math.hypot(a, b) - 3) / 4)),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i)));
      g.computeVertexNormals();
      tint(g, (a, y, b) => C(grass[0]).lerp(C(grass[1]), 0.5 + 0.5 * Math.sin(a * 1.7) * Math.sin(b * 1.3 + a)));
      const floor = new THREE.Mesh(g, kit.hero(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
      floor.receiveShadow = true;
      kit.world.add(floor);
      yield;
      return {
        ground: hill,
        tod: (t) => {
          S.tod(t);
          far.forEach((r) => r.tod(t));
        },
        step: (dt, now) => S.tick(now),
      };
    },

    kinds: {
      plant: {
        size: 0.8,
        parts: {
          body: { on: 'scene' },
          badge: {
            demo: [
              [-0.5, 0],
              [0, 0.5],
              [0.5, 0],
              [0, -0.5],
              [-0.5, 0],
            ],
          },
        }, // no `make`: the puffed drawing on its feet
        make(t, kit) {
          // the body, and in front of it whatever else the child drew for it
          const b = kit.standing(t.art, 0.8),
            g = b.root,
            mark = t.parts.badge && kit.puffed(t.parts.badge, { size: 0.3 });
          if (mark) {
            mark.position.set(0, 1, 0.42);
            g.add(mark);
          }
          return {
            ...b,
            step: (dt, now) => {
              b.body.rotation.y = kit.calm ? 0 : Math.sin(now + t.x) * 0.25;
            },
            tap: () => {
              kit.jump(t);
              kit.play('giggle');
            },
          };
        },
        tools: (t, kit) => [
          {
            id: 'badge',
            name: 'Draw one more thing on it',
            pic: pic(at('<circle cx="24" cy="24" r="18" fill="#9fe07a"/>', -4, 0) + crayon(28, 38, '#e8408a')),
            tap: () => kit.begin({ kind: 'plant', id: t.id, part: 'badge' }),
          },
        ],
      },
      stone: { size: 0.5, parts: { body: { paint: false, base: '#c9b8e8', paper: '#fdf6ff' } }, can: { redraw: false } },
    },
    buttons: (kit) =>
      kit.stage === 'rain'
        ? [{ id: 'stop', name: 'Done', pic: PIC.check, bg: '#1f9d57', tap: () => kit.mode('play') }]
        : [
            {
              id: 'make-plant',
              name: 'Draw something new',
              pic: pic(
                '<path d="M24 6C12 6 8 16 11 25s8 14 13 14 12-6 12-16S35 6 24 6z" fill="#fff" stroke="#1b2a63" stroke-width="2.800" stroke-dasharray=".1 5"/>' +
                  crayon(29, 40, '#e8408a'),
              ),
              tap: () => kit.begin({ kind: 'plant' }),
            },
            {
              id: 'make-stone',
              name: 'Draw a stone',
              pic: pic('<path d="M6 36c0-12 8-20 18-20s18 8 18 20z" fill="#c9b8e8" stroke="#1b2a63" stroke-width="2.600"/>'),
              tap: () => kit.begin({ kind: 'stone' }),
            },
            {
              id: 'rain',
              name: 'Make it rain',
              pic: pic(
                '<path d="M12 28a8 8 0 0 1 1-16 11 11 0 0 1 21-1 8.500 8.500 0 0 1 1 17z" fill="#fff" stroke="#1b2a63" stroke-width="2.600"/><path d="M15 34l-2 7M24 34l-2 7M33 34l-2 7" stroke="#2f74f0" stroke-width="3.400" stroke-linecap="round"/>',
              ),
              bg: '#dff1ff',
              tap: () => kit.mode('rain'),
            },
            ...(kit.things.length
              ? [
                  {
                    id: 'all',
                    name: 'All my things',
                    pic: badge(kit.picOf(kit.things[0]), ''),
                    tap: () =>
                      kit.tray(
                        kit.things.map((t, i) => ({
                          id: 'thing-' + i,
                          name: 'Thing',
                          pic: badge(kit.picOf(t), ''),
                          tap: () => {
                            kit.tray(null);
                            kit.choose(t);
                          },
                        })),
                      ),
                  },
                ]
              : []),
          ],
    touch(type, p, kit) {
      if (kit.stage !== 'rain') return false;
      const w = kit.plane(p, 1);
      kit.burst(w[0], w[1], w[2], 6, 0.8, '#9adfff');
      if (type === 'down') kit.play('snow');
      return true;
    },
  });
