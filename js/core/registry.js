// 演出资源 ID 注册表（不依赖 DOM）。剧本只能引用这里列出的 ID，
// 测试会校验剧本引用与美术/音频实现是否一一对应。
export const FACES = ['neutral', 'flat', 'wide', 'away', 'soft', 'closed', 'smug', 'fluster', 'sad', 'sleepy'];
export const FORMS = ['cat', 'witch'];
export const POSES = ['sit', 'curl'];
export const BGS = ['black', 'title', 'void', 'crossing', 'room', 'store', 'river', 'train'];
export const BGMS = ['none', 'blues', 'home', 'dream', 'tension'];
export const AMBS = ['none', 'rain', 'city', 'river', 'train', 'room'];
export const SFXS = [
  'tap', 'unlock', 'meow', 'meow2', 'purr', 'thud', 'horn', 'brake', 'crash', 'heartbeat',
  'shimmer', 'page', 'can', 'bell', 'print', 'hum_a', 'hum_b', 'hum_full', 'growl', 'chime',
];
export const FXS = ['flash', 'softflash', 'shake', 'fadeout', 'fadein', 'heartbeat', 'transform', 'headlight', 'handwriting'];
export const UI_KEYS = ['hud', 'journal', 'history', 'goal'];
