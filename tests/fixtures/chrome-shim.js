// Browser test harness only. It runs the built scripts when unmanaged Chromium
// is unavailable and never ships in the extension.
(() => {
  const changes = [];
  const messages = [];
  const channel = new BroadcastChannel("github-rpg-test");
  const prefix = "__rpg_storage_";
  const pending = new Map();
  const applyChanges = changeset => changes.forEach(listener => listener(changeset, "local"));
  const read = key => JSON.parse(localStorage.getItem(prefix + key) ?? "null") ?? undefined;

  channel.onmessage = ({ data }) => {
    if (data.changes) applyChanges(data.changes);
    if (data.response && pending.has(data.id)) {
      pending.get(data.id)(data.value);
      pending.delete(data.id);
    }
    if (data.request) {
      for (const listener of messages) {
        listener(data.message, { url: data.url, frameId: 0 }, value => {
          channel.postMessage({ response: true, id: data.id, value });
        });
      }
    }
  };

  globalThis.chrome = {
    storage: {
      local: {
        async get(keys) {
          return Object.fromEntries([keys].flat().map(key => [key, read(key)]));
        },
        async set(values) {
          const output = {};
          for (const [key, value] of Object.entries(values)) {
            output[key] = { oldValue: read(key), newValue: value };
            localStorage.setItem(prefix + key, JSON.stringify(value));
          }
          channel.postMessage({ changes: output });
          applyChanges(output);
        }
      },
      onChanged: { addListener: listener => changes.push(listener) }
    },
    commands: {
      onCommand: { addListener() {} },
      async getAll() { return [{ name: "toggle-rpg", shortcut: "Alt+Shift+G" }]; }
    },
    runtime: {
      getURL: path => `${location.origin}/__rpg/${path}`,
      onMessage: { addListener: listener => messages.push(listener) },
      sendMessage(message) {
        const id = crypto.randomUUID();
        return new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            pending.delete(id);
            reject(new Error("Harness worker did not respond"));
          }, 5000);
          pending.set(id, value => {
            clearTimeout(timeout);
            resolve(value);
          });
          channel.postMessage({ request: true, id, message, url: location.href });
        });
      }
    }
  };
})();
