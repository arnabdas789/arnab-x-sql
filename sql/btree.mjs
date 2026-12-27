export class BPlusTree {
  constructor(order = 4) {
    this.order = order;
    this.root = { leaf: true, keys: [], values: [], next: null };
  }

  insert(key, value) {
    const split = this._insert(this.root, key, value);
    if (split) {
      this.root = { leaf: false, keys: [split.key], children: [this.root, split.right] };
    }
  }

  _insert(node, key, value) {
    if (node.leaf) {
      let i = 0;
      while (i < node.keys.length && node.keys[i] < key) i++;
      if (node.keys[i] === key) {
        node.values[i] = value;
        return null;
      }
      node.keys.splice(i, 0, key);
      node.values.splice(i, 0, value);
      if (node.keys.length < this.order) return null;

      const mid = Math.floor(node.keys.length / 2);
      const right = {
        leaf: true,
        keys: node.keys.splice(mid),
        values: node.values.splice(mid),
        next: node.next,
      };
      node.next = right;
      return { key: right.keys[0], right };
    }

    let i = 0;
    while (i < node.keys.length && key >= node.keys[i]) i++;
    const split = this._insert(node.children[i], key, value);
    if (!split) return null;

    node.keys.splice(i, 0, split.key);
    node.children.splice(i + 1, 0, split.right);
    if (node.keys.length < this.order) return null;

    const mid = Math.floor(node.keys.length / 2);
    const upKey = node.keys[mid];
    const right = {
      leaf: false,
      keys: node.keys.splice(mid + 1),
      children: node.children.splice(mid + 1),
    };
    node.keys.pop();
    return { key: upKey, right };
  }

  range(minKey, maxKey) {
    let cur = this.root;
    while (!cur.leaf) {
      let i = 0;
      while (i < cur.keys.length && minKey >= cur.keys[i]) i++;
      cur = cur.children[i];
    }
    const out = [];
    while (cur) {
      for (let i = 0; i < cur.keys.length; i++) {
        const k = cur.keys[i];
        if (k > maxKey) return out;
        if (k >= minKey) out.push([k, cur.values[i]]);
      }
      cur = cur.next;
    }
    return out;
  }
}
