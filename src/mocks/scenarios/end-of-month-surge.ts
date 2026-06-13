import type { MockDataSlice } from '../state'
import { distributorHQs } from '../fixtures/dcs'
import { suppliers } from '../fixtures/suppliers'
import { skus } from '../fixtures/skus'
import { users } from '../fixtures/users'
import { contracts } from '../fixtures/contracts'
import { buildScenario } from './_helpers'

const built = buildScenario({
  promotePending: 8,
  promoteSent: 5,
  promoteAcknowledged: 4,
  promoteShipped: 3,
  promotePartial: 2,
  exceptions: [
    { reason: 'short_shipped', note: 'Long-lead supplier short shipped 30% of qty' },
  ],
  manualBoost: 6,
  seed: 47,
})

const scenario: MockDataSlice = {
  hqs: distributorHQs,
  suppliers,
  skus,
  users,
  contracts,
  inventory: built.inventory,
  pos: built.pos,
  poLines: built.poLines,
  batches: built.batches,
  messages: built.messages,
  discrepancies: built.discrepancies,
  receipts: built.receipts,
}

export default scenario
