import type { MockDataSlice } from '../state'
import { distributorHQs } from '../fixtures/dcs'
import { suppliers } from '../fixtures/suppliers'
import { skus } from '../fixtures/skus'
import { users } from '../fixtures/users'
import { contracts } from '../fixtures/contracts'
import { buildScenario } from './_helpers'

const built = buildScenario({
  promotePending: 3,
  promoteSent: 4,
  promoteAcknowledged: 3,
  promoteShipped: 2,
  promotePartial: 1,
  exceptions: [],
  manualBoost: 0,
  seed: 11,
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
