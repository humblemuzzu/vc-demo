const Bills = {
  current: null,

  init() {
    this.current = {
      id: crypto.randomUUID(),
      name: '',
      date: new Date().toISOString().split('T')[0],
      people: [],
      items: [],
      splitType: 'item',
      tax: 0,
      tip: 0
    };
  },

  addPerson(name) {
    const trimmed = name.trim();
    if (trimmed && !this.current.people.includes(trimmed)) {
      this.current.people.push(trimmed);
      return true;
    }
    return false;
  },

  removePerson(name) {
    this.current.people = this.current.people.filter(p => p !== name);
    this.current.items.forEach(item => {
      item.assignedTo = item.assignedTo.filter(p => p !== name);
    });
  },

  addItem() {
    this.current.items.push({
      id: crypto.randomUUID(),
      name: '',
      price: 0,
      assignedTo: []
    });
    return this.current.items[this.current.items.length - 1];
  },

  removeItem(id) {
    this.current.items = this.current.items.filter(i => i.id !== id);
  },

  toggleAssign(itemId, person) {
    const item = this.current.items.find(i => i.id === itemId);
    if (!item) return;
    const idx = item.assignedTo.indexOf(person);
    if (idx === -1) {
      item.assignedTo.push(person);
    } else {
      item.assignedTo.splice(idx, 1);
    }
  },

  setSplitType(type) {
    this.current.splitType = type;
  },

  calculate() {
    const bill = this.current;
    const people = bill.people;
    if (people.length === 0) return null;

    const itemsTotal = bill.items.reduce((sum, i) => sum + (i.price || 0), 0);
    const grandTotal = itemsTotal + (bill.tax || 0) + (bill.tip || 0);

    const balances = {};
    people.forEach(p => { balances[p] = 0; });

    if (bill.splitType === 'even') {
      const perPerson = grandTotal / people.length;
      people.forEach(p => { balances[p] = perPerson; });
    } else {
      bill.items.forEach(item => {
        const assignees = item.assignedTo.filter(p => people.includes(p));
        if (assignees.length === 0) return;

        const perPerson = item.price / assignees.length;
        assignees.forEach(p => { balances[p] += perPerson; });
      });

      const subtotalAssigned = Object.values(balances).reduce((s, v) => s + v, 0);
      if (subtotalAssigned > 0) {
        const overheadRatio = grandTotal / subtotalAssigned;
        people.forEach(p => { balances[p] *= overheadRatio; });
      }
    }

    const settlement = this.computeSettlement(balances);
    return { balances, settlement, grandTotal, itemsTotal };
  },

  computeSettlement(balances) {
    const debtors = [];
    const creditors = [];

    Object.entries(balances).forEach(([person, amount]) => {
      const rounded = Math.round(amount * 100) / 100;
      if (rounded < -0.005) {
        debtors.push({ person, amount: -rounded });
      } else if (rounded > 0.005) {
        creditors.push({ person, amount: rounded });
      }
    });

    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const transactions = [];
    let i = 0, j = 0;

    while (i < debtors.length && j < creditors.length) {
      const d = debtors[i];
      const c = creditors[j];
      const transfer = Math.min(d.amount, c.amount);

      if (transfer > 0.005) {
        transactions.push({
          from: d.person,
          to: c.person,
          amount: Math.round(transfer * 100) / 100
        });
      }

      d.amount -= transfer;
      c.amount -= transfer;

      if (d.amount < 0.005) i++;
      if (c.amount < 0.005) j++;
    }

    return transactions;
  }
};
