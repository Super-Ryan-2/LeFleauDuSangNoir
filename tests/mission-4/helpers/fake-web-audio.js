"use strict";

class FakeAudioParam {
  constructor(value = 0) {
    this.value = value;
    this.events = [];
  }
  setValueAtTime(value, time) {
    this.value = value;
    this.events.push({ type: "set", value, time });
    return this;
  }
  linearRampToValueAtTime(value, time) {
    this.value = value;
    this.events.push({ type: "linear", value, time });
    return this;
  }
  exponentialRampToValueAtTime(value, time) {
    this.value = value;
    this.events.push({ type: "exponential", value, time });
    return this;
  }
  setTargetAtTime(value, time, constant) {
    this.value = value;
    this.events.push({ type: "target", value, time, constant });
    return this;
  }
  cancelScheduledValues(time) {
    this.events.push({ type: "cancel", time });
    return this;
  }
}

class FakeAudioNode {
  constructor(context, kind) {
    this.context = context;
    this.kind = kind;
    this.connections = [];
    this.channelCount = 2;
    this.channelCountMode = "max";
    this.channelInterpretation = "speakers";
    context.nodes.push(this);
  }
  connect(destination) {
    this.connections.push(destination);
    return destination;
  }
  disconnect() {
    this.connections.length = 0;
  }
}

class FakeSourceNode extends FakeAudioNode {
  constructor(context, kind) {
    super(context, kind);
    this.startCalls = [];
    this.stopCalls = [];
    this.listeners = new Map();
    this.playbackRate = new FakeAudioParam(1);
  }
  start(...args) {
    this.startCalls.push(args);
    this.context.started.push(this);
  }
  stop(...args) {
    this.stopCalls.push(args);
    this.context.stopped.push(this);
    const listeners = this.listeners.get("ended") || [];
    listeners.forEach((listener) => listener({ target: this }));
  }
  addEventListener(type, callback) {
    const list = this.listeners.get(type) || [];
    list.push(callback);
    this.listeners.set(type, list);
  }
}

class FakeAudioContext {
  constructor(options = {}) {
    this.currentTime = options.currentTime || 0;
    this.sampleRate = options.sampleRate || 44100;
    this.state = "suspended";
    this.nodes = [];
    this.started = [];
    this.stopped = [];
    this.destination = new FakeAudioNode(this, "destination");
    this.listener = new FakeAudioNode(this, "listener");
    this.listener.positionX = new FakeAudioParam(0);
    this.listener.positionY = new FakeAudioParam(0);
    this.listener.positionZ = new FakeAudioParam(0);
    this.listener.forwardX = new FakeAudioParam(0);
    this.listener.forwardY = new FakeAudioParam(0);
    this.listener.forwardZ = new FakeAudioParam(-1);
    this.listener.upX = new FakeAudioParam(0);
    this.listener.upY = new FakeAudioParam(1);
    this.listener.upZ = new FakeAudioParam(0);
    this.listener.setPosition = (x, y, z) => {
      this.listener.positionX.value = x;
      this.listener.positionY.value = y;
      this.listener.positionZ.value = z;
    };
    this.listener.setOrientation = (x, y, z, upX, upY, upZ) => {
      this.listener.forwardX.value = x;
      this.listener.forwardY.value = y;
      this.listener.forwardZ.value = z;
      this.listener.upX.value = upX;
      this.listener.upY.value = upY;
      this.listener.upZ.value = upZ;
    };
    this.resumeCalls = 0;
    this.closeCalls = 0;
  }
  createGain() {
    const node = new FakeAudioNode(this, "gain");
    node.gain = new FakeAudioParam(1);
    return node;
  }
  createDynamicsCompressor() {
    const node = new FakeAudioNode(this, "compressor");
    ["threshold", "knee", "ratio", "attack", "release"].forEach((key) => { node[key] = new FakeAudioParam(0); });
    return node;
  }
  createOscillator() {
    const node = new FakeSourceNode(this, "oscillator");
    node.frequency = new FakeAudioParam(440);
    node.detune = new FakeAudioParam(0);
    node.type = "sine";
    return node;
  }
  createBufferSource() {
    const node = new FakeSourceNode(this, "buffer-source");
    node.buffer = null;
    node.loop = false;
    return node;
  }
  createBiquadFilter() {
    const node = new FakeAudioNode(this, "filter");
    node.type = "lowpass";
    node.frequency = new FakeAudioParam(350);
    node.Q = new FakeAudioParam(1);
    node.gain = new FakeAudioParam(0);
    return node;
  }
  createPanner() {
    const node = new FakeAudioNode(this, "panner");
    node.positionX = new FakeAudioParam(0);
    node.positionY = new FakeAudioParam(0);
    node.positionZ = new FakeAudioParam(0);
    node.setPosition = (x, y, z) => {
      node.positionX.value = x;
      node.positionY.value = y;
      node.positionZ.value = z;
    };
    return node;
  }
  createBuffer(channels, length, sampleRate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return {
      numberOfChannels: channels,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData(channel) { return data[channel]; }
    };
  }
  async resume() {
    this.resumeCalls += 1;
    this.state = "running";
  }
  async suspend() {
    this.state = "suspended";
  }
  async close() {
    this.closeCalls += 1;
    this.state = "closed";
  }
}

function createFakeAudioContext(options) {
  return new FakeAudioContext(options);
}

module.exports = { FakeAudioParam, FakeAudioNode, FakeSourceNode, FakeAudioContext, createFakeAudioContext };
