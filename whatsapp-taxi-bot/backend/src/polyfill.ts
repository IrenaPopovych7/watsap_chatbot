// Polyfills for older Node versions
if (!(Object as any).hasOwn) {
  Object.defineProperty(Object, 'hasOwn', {
    value: function (obj: any, prop: PropertyKey) {
      return Object.prototype.hasOwnProperty.call(obj, prop);
    },
    configurable: true,
    writable: true,
  });
}
