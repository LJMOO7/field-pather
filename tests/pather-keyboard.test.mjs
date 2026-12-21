// Run with node --test tests/*.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const script = readFileSync(new URL('../pather.js', import.meta.url), 'utf8');

// Load the deployed page script with no network or OS keyboard access.
function page() {
  const events = new EventTarget();
  const attributes = new Map();
  const elements = new Map();
  function getElementById(id) {
    if (!elements.has(id)) elements.set(id, {
      setAttribute(name, value) { attributes.set(id + '/' + name, value); },
      removeAttribute() {},
      addEventListener() {},
      style: {},
      classList: {toggle() {}, contains() { return false; }}
    });
    return elements.get(id);
  }
  let socket;
  const packets = [];
  const context = vm.createContext({
    ArrayBuffer,
    window: events, addEventListener: events.addEventListener.bind(events),
    document: Object.assign(events, {getElementById, documentElement: {style: {setProperty() {}}}}),
    location: {hostname: 'localhost'}, innerWidth: 900, innerHeight: 600,
    performance: {now: () => 1000}, TextDecoder, TextEncoder,
    setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {}, requestAnimationFrame() {},
    fetch: () => new Promise(() => {}),
    WebSocket: class {
      constructor() { socket = this; }
      static OPEN = 1;
      readyState = 1;
      send(data) { packets.push(Buffer.from(data)); }
    }
  });
  vm.runInContext(script, context);
  vm.runInContext("canPublish = true; state.status = 'Ready'; lastSync = 1; clockOffset = 0;", context);
  const key = (type, code) => events.dispatchEvent(Object.assign(new Event(type), {code, key: code.slice(3)}));
  return {events, packets, key, context, socket, attributes};
}

test('clock correction cannot put key releases or resume before the corresponding presses', () => {
  const {key, packets, context} = page();
  key('keydown', 'KeyV');
  key('keydown', 'KeyP');
  vm.runInContext('clockOffset = -200000;', context);
  key('keyup', 'KeyV');
  key('keydown', 'KeyX'); // ignored during freeze
  key('keydown', 'KeyP');
  assert.deepEqual(packets.map(p => p[1]), [5, 4, 5, 4]);
  for (const i of [0, 1]) assert.ok(packets[i + 2].readBigUInt64BE(3) > packets[i].readBigUInt64BE(3));
});

test('focus loss releases held keys and leaves unrelated keys alone', () => {
  const {key, events, packets} = page();
  key('keydown', 'KeyB');
  key('keydown', 'KeyW');
  key('keydown', 'ArrowDown');
  events.dispatchEvent(new Event('blur'));
  key('keyup', 'KeyW');
  assert.deepEqual(packets.map(p => p.toString('utf8', 13)), ['87|1', '87,264|2', 'blur|3']);
});


test('idle heartbeats yield the joystick without releasing keyboard enable ownership', () => {
  const {key, packets, context, events} = page();
  vm.runInContext('sendKeys(true)', context);
  key('keydown', 'KeyT');
  key('keyup', 'KeyT');
  key('keydown', 'Enter');
  key('keyup', 'Enter');
  assert.deepEqual(packets.map(p => p.toString('utf8', 13)),
    ['idle|1', '84|2', 'idle|3', '257|4', 'idle|5']);
  events.dispatchEvent(new Event('blur'));
  assert.equal(packets.at(-1).toString('utf8', 13), 'blur|6');
});

test('the map defaults to blue and follows live red and blue alliance updates', () => {
  const {socket, context, attributes} = page();
  const render = () => vm.runInContext('render()', context);
  const transform = () => attributes.get('world/transform');
  const setRed = red => {
    // One NT4 MessagePack packet: [topic ID, timestamp, boolean type, value].
    socket.onmessage({data: Uint8Array.of(0x94, 7, 0, 0, red ? 0xc3 : 0xc2).buffer});
    render();
  };
  render();
  assert.equal(transform(), 'translate(0 8.069) scale(1 -1)');
  socket.onmessage({data: JSON.stringify([{
    method: 'announce', params: {id: 7, name: '/SmartDashboard/Pather/Red'}
  }])});
  setRed(true);
  assert.equal(transform(), 'translate(16.541 0) scale(-1 1)');
  setRed(false);
  assert.equal(transform(), 'translate(0 8.069) scale(1 -1)');
});
