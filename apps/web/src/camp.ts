import Phaser from 'phaser';

const worldWidth = 640;
const worldHeight = 360;

// The scaffold uses geometry for the camp until approved assets are available.
function drawCamp(this: Phaser.Scene) {
  const scenery = this.add.graphics();
  scenery.fillGradientStyle(0x101d35, 0x162335, 0x376074, 0x376074);
  scenery.fillRect(0, 0, worldWidth, worldHeight);

  scenery.fillStyle(0xd2e3e3, 0.75);
  const stars = [
    [37, 46], [78, 93], [132, 57], [178, 106], [215, 36], [288, 68],
    [330, 43], [356, 94], [419, 44], [466, 105], [551, 81], [607, 45],
  ];
  for (const [x, y] of stars) scenery.fillRect(x, y, 2, 2);
  scenery.fillStyle(0xd7e4d8);
  scenery.fillCircle(493, 68, 22);

  scenery.fillStyle(0x2d4e62);
  scenery.fillTriangle(-105, 226, 121, 93, 325, 226);
  scenery.fillTriangle(237, 226, 426, 111, 692, 226);
  scenery.fillStyle(0x527285);
  scenery.fillTriangle(56, 131, 121, 93, 178, 130);
  scenery.fillTriangle(378, 141, 426, 111, 494, 140);
  scenery.fillStyle(0x73939c);
  scenery.fillRect(0, 223, worldWidth, 137);
  scenery.fillStyle(0x8dabb0);
  scenery.fillRect(0, 224, worldWidth, 7);
  scenery.fillEllipse(330, 312, 650, 45);
  scenery.fillStyle(0x607e8d);
  scenery.fillEllipse(340, 303, 425, 45);

  scenery.fillStyle(0x20333f);
  scenery.fillRect(143, 240, 126, 53);
  scenery.fillTriangle(130, 246, 197, 198, 282, 246);
  scenery.fillStyle(0xb9ced0);
  scenery.fillTriangle(131, 243, 197, 198, 276, 244);
  scenery.fillStyle(0x66493c);
  scenery.fillRect(201, 260, 21, 33);
  scenery.fillStyle(0xf9bc74);
  scenery.fillRect(159, 256, 24, 16);
  scenery.lineStyle(2, 0x513b36);
  scenery.lineBetween(171, 256, 171, 272);
  scenery.lineBetween(159, 264, 183, 264);

  scenery.fillStyle(0x243944);
  for (const [x, y] of [[56, 235], [89, 263], [514, 235], [560, 267], [603, 237]]) {
    scenery.fillTriangle(x - 17, y + 10, x, y - 46, x + 17, y + 10);
    scenery.fillTriangle(x - 23, y + 23, x, y - 28, x + 23, y + 23);
    scenery.fillRect(x - 3, y + 10, 6, 20);
  }

  scenery.fillStyle(0xf1b579, 0.28);
  scenery.fillEllipse(356, 305, 123, 25);
  scenery.fillStyle(0x3e3839);
  scenery.fillEllipse(356, 302, 36, 12);
  scenery.fillStyle(0xf09954);
  scenery.fillTriangle(345, 300, 355, 272, 367, 300);
  scenery.fillStyle(0xffdfa2);
  scenery.fillTriangle(351, 300, 357, 283, 361, 300);
}

export function mountCamp(parent: HTMLDivElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: worldWidth,
    height: worldHeight,
    pixelArt: true,
    audio: { noAudio: true },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: { create: drawCamp },
  });
}
