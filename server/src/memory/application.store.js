/*
 * ApplicationStore
 * Role: Persist action plans and application history in-memory (replaceable with DB).
 */

const store = {
  plans: {},
  seq: 1,
};

class ApplicationStore {
  static savePlan(plan) {
    const id = `plan_${store.seq++}`;
    store.plans[id] = { id, ...plan };
    return id;
  }

  static getPlan(id) {
    return store.plans[id] || null;
  }

  static updatePlan(id, updated) {
    if (!store.plans[id]) return false;
    store.plans[id] = { ...store.plans[id], ...updated };
    return true;
  }
}

module.exports = { ApplicationStore };
