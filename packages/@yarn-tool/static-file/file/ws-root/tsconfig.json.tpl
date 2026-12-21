{
  "extends": "../tsconfig.json",
  "compilerOptions": {
    "module": "esnext",
    "moduleResolution": "bundler",
    "noEmit": true,
    "declaration": false,
    "noUnusedParameters": false,
    "allowUnusedLabels": true,
    "noUnusedLocals": false,
    "noPropertyAccessFromIndexSignature": false,
    "ignoreDeprecations": "6.0",
    "types": [
      // "jest",
      "node"
    ]
  },
  "exclude": [
    "node_modules",
    "__fixtures__",
    "__snapshots__",
    "coverage"
  ]
}
