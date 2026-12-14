/// <reference types="node" />

import { registerRewriteCommandTests } from './lib/rewrite-command-harness';

import { rewriteYarnTestGroups } from './fixtures/rewrite-yarn-test-cases';

registerRewriteCommandTests(rewriteYarnTestGroups);
