'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

function createCanvas() {
  const canvas = {
    width: 300,
    height: 150,
    style: {},
    operations: [],
    getContext(type) {
      if (type !== '2d') return null;
      if (canvas.context) return canvas.context;
      const target = {
        canvas,
        fillStyle: '#000000',
        imageSmoothingEnabled: true,
        fillRect(x, y, width, height) {
          canvas.operations.push({ type: 'fillRect', color: target.fillStyle, x, y, width, height });
        },
        clearRect(x, y, width, height) {
          canvas.operations.push({ type: 'clearRect', x, y, width, height });
        },
        drawImage(...args) {
          canvas.operations.push({ type: 'drawImage', args });
        },
        getImageData(x, y, width, height) {
          return { data: new Uint8ClampedArray(Math.max(0, width * height * 4)), width, height };
        },
        measureText(text) {
          return { width: String(text).length * 8 };
        }
      };
      canvas.context = new Proxy(target, {
        get(object, property) {
          if (property in object) return object[property];
          return (...args) => {
            canvas.operations.push({ type: String(property), args });
          };
        },
        set(object, property, value) {
          object[property] = value;
          return true;
        }
      });
      return canvas.context;
    },
    toDataURL() {
      return 'data:image/png;base64,';
    }
  };
  return canvas;
}

function createHarness(root) {
  const THREE = require(path.join(root, 'mission-1-30min/js/three.r128.min.js'));
  const canvases = [];
  const document = {
    createElement(tag) {
      if (tag !== 'canvas') return { style: {}, tagName: tag.toUpperCase() };
      const canvas = createCanvas();
      canvases.push(canvas);
      return canvas;
    },
    createElementNS(namespace, tag) {
      return this.createElement(tag);
    }
  };
  const sandbox = {
    THREE,
    console,
    document,
    window: { devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} },
    performance: { now: () => 0 },
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    TextEncoder,
    TextDecoder,
    Uint8Array,
    Uint8ClampedArray,
    ArrayBuffer,
    Math,
    Date,
    JSON,
    Map,
    Set,
    Promise
  };
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);

  function load(relativePath) {
    const filename = path.join(root, relativePath);
    const code = fs.readFileSync(filename, 'utf8');
    vm.runInContext(code, sandbox, { filename });
  }

  function evaluate(expression) {
    return vm.runInContext(expression, sandbox);
  }

  function loadCore() {
    [
      'mission-1-30min/js/standalone-helpers.js',
      'mission-1-30min/js/standalone-app-prefix.js',
      'mission-1-30min/js/mission-1-content.js',
      'mission-1-30min/js/rodeur-system.js',
      'mission-1-30min/js/arrival-system.js',
      'mission-1-30min/js/village-interactions.js',
      'mission-1-30min/js/mission-1-system.js'
    ].forEach(load);
  }

  function createScene() {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 110);
    camera.rotation.order = 'YXZ';
    return { scene, camera };
  }

  function createEnvironment(scene) {
    const houses = Array.from({ length: 4 }, (_, index) => {
      const group = new THREE.Group();
      group.position.set(index * 12, 0, 0);
      const front = new THREE.Group();
      group.add(front);
      scene.add(group);
      return { group, front, depth: 4, yaw: 0 };
    });
    return { houses };
  }

  return { sandbox, document, canvases, load, evaluate, loadCore, createScene, createEnvironment, THREE };
}

module.exports = { createHarness };
