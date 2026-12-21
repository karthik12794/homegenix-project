
export const bookings = [
  {
    id: "HG1001",

    userId: "demo-user",

    service: "Electrician",

    customer: "Sample Customer",

    worker: {
      id: 1,
      name: "Rahul Kumar",
      profession: "Electrician",
    },

    workerId: 1,

    problem: "Ceiling fan is not working.",

    amount: 500,
    tip: 0,

    status: "ACCEPTED",

    date: "2026-12-20",

    location: "Vijayawada",

    paymentStatus: "UNPAID",

    createdAt: "2026-12-20T08:00:00.000Z",
  },

  {
    id: "HG1002",

    userId: "demo-user",

    service: "Plumber",

    customer: "Sample Customer",

    worker: null,

    workerId: null,

    problem: "Water tap leakage.",

    amount: 300,
    tip: 50,

    status: "REQUESTED",

    date: "2026-12-20",

    location: "Vijayawada",

    paymentStatus: "UNPAID",

    createdAt: "2026-12-20T09:00:00.000Z",
  },
];
