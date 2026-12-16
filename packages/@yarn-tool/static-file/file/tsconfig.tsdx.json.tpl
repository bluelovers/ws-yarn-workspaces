{
  "extends": "@bluelovers/tsconfig/tsdx/index.json",
  "compilerOptions": {
    "moduleResolution": "bundler",
    "importHelpers": true,
    "noPropertyAccessFromIndexSignature": true,
    "ignoreDeprecations": "6.0",
    "rootDir": "src",
    "paths": {
      "@/*": ["./src/*"],
      "#/*": ["./*"]
    },
    "types": [
      "node"
    ]
  },
  "exclude": [
    "dist",
    "node_modules",
    "__fixtures__",
    "__snapshots__",
    "coverage",
    "test"
  ]
}
