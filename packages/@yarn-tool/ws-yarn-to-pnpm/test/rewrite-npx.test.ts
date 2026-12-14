/// <reference types="node" />

import { registerRewriteCommandTests } from './lib/rewrite-command-harness';

import { rewriteNpxTestGroups } from './fixtures/rewrite-npx-test-cases';

registerRewriteCommandTests(rewriteNpxTestGroups);
