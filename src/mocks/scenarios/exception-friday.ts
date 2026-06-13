import type { MockDataSlice } from '../state'
import { distributorHQs } from '../fixtures/dcs'
import { suppliers } from '../fixtures/suppliers'
import { skus } from '../fixtures/skus'
import { users } from '../fixtures/users'
import { contracts } from '../fixtures/contracts'
import { buildScenario } from './_helpers'

const built = buildScenario({
  promotePending: 5,
  promoteSent: 3,
  promoteAcknowledged: 2,
  promoteShipped: 2,
  promotePartial: 3,
  exceptions: [
    { reason: 'short_shipped', note: 'Supplier delivered 60% of confirmed qty, citing raw material shortage' },
    { reason: 'damaged', note: 'Two cartons crushed during transit, returned to supplier' },
    { reason: 'late', note: 'Delivery 5 days late versus confirmed window' },
  ],
  manualBoost: 2,
  seed: 29,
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
