{
  "extends": "@bluelovers/tsconfig/tsdx/index.json",
  "compilerOptions": {
    "importHelpers": true,
    "moduleResolution": "bundler",
    "ignoreDeprecations": "6.0",
    "rootDir": "src",
    "paths": {
      "@/*": ["./src/*"],
      "#/*": ["./*"]
    }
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
