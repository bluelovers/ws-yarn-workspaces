/// <reference types="node" />

import { registerRewriteCommandTests } from './lib/rewrite-command-harness';

import { rewriteEchoTestGroups } from './fixtures/rewrite-echo-test-cases';

registerRewriteCommandTests(rewriteEchoTestGroups);
