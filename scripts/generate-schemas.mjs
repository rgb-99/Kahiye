import { mkdirSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { proposalSchema } from '../src/domain/workflow.ts';

const output = new URL('../schemas/', import.meta.url);
mkdirSync(output, { recursive: true });
writeFileSync(new URL('proposal.schema.json', output),
  JSON.stringify(z.toJSONSchema(proposalSchema, { target: 'draft-2020-12' }), null, 2) + '\n',
);
