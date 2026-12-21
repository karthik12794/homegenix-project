
/* =====================================================
   HOMEGENIX - PREMIUM DEMO EMPLOYEE DATABASE
   800 Fictional Employees | 16 Professions
   50 Employees per Profession
   Frontend-only | No database required
===================================================== */

const professions = [
  "Electrician",
  "Plumber",
  "Carpenter",
  "AC Repair",
  "Painter",
  "Cleaner",
  "Pest Control",
  "Appliance Repair",
  "RO Service",
  "Washing Machine",
  "Refrigerator",
  "Interior Work",
  "Gardening",
  "House Shifting",
  "Mechanic",
  "Other Services",
];

const firstNames = [
  "Rahul", "Arjun", "Sandeep", "Suresh", "Mahesh",
  "Ramesh", "Kiran", "Naveen", "Praveen", "Vamsi",
  "Ravi", "Chandu", "Manoj", "Harish", "Dinesh",
  "Ajay", "Prasad", "Lokesh", "Surya", "Anil",
  "Bharath", "Sai", "Nikhil", "Rohit", "Pavan",
  "Raghu", "Mohan", "Abhishek", "Tarun", "Karthik",
  "Gopi", "Deepak", "Srinivas", "Varun", "Chaitanya",
  "Suman", "Rakesh", "Madhav", "Sathish", "Naresh",
  "Pradeep", "Uday", "Nagarjuna", "Akash", "Vijay",
  "Manish", "Ranjith", "Teja", "Aditya", "Harsha",
];

const surnames = [
  "Kumar", "Reddy", "Rao", "Varma", "Krishna",
  "Babu", "Prasad", "Chowdary", "Naidu", "Sharma",
  "Murthy", "Gopal", "Teja", "Mohan", "Sai",
  "Nath", "Sekhar", "Kiran", "Raj", "Anand",
];

const areas = [
  "Benz Circle",
  "Governorpet",
  "Patamata",
  "Labbipet",
  "Moghalrajpuram",
  "Gunadala",
  "Kanuru",
  "Poranki",
  "Gollapudi",
  "Ramavarappadu",
  "Ajit Singh Nagar",
  "Payakapuram",
];

const streets = [
  "MG Road",
  "Main Road",
  "Eluru Road",
  "Ring Road",
  "Museum Road",
  "Polyclinic Road",
  "Bunder Road",
  "Besant Road",
  "Siddhartha Nagar",
  "Veterinary Colony",
];

const experienceOptions = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12,
];

const createWorker = (id, profession, index) => {
  const firstName =
    firstNames[(index * 7 + id) % firstNames.length];

  const surname =
    surnames[(index * 3 + id) % surnames.length];

  const name = `${firstName} ${surname}`;

  const area = areas[(index + id) % areas.length];

  const street = streets[(index * 2 + id) % streets.length];

  // Store experience as a number, not a string.
  const experience =
    experienceOptions[(index + id * 2) % experienceOptions.length];

  const rating = Number(
    (4.2 + ((id * 7) % 9) / 10).toFixed(1)
  );

  const completedJobs = 35 + ((id * 17) % 220);

  const distance = Number(
    (1.5 + ((id * 13) % 285) / 10).toFixed(1)
  );

  return {
    id,
    name,
    profession,
    experience,
    rating,
    completedJobs,
    distance,

    available: id % 4 !== 0,

    location: "Vijayawada",

    address: `${street}, ${area}, Vijayawada, Andhra Pradesh`,

    phone: `+91 00000 ${String(id).padStart(5, "0")} (Demo)`,

    photo: `https://i.pravatar.cc/500?img=${((id - 1) % 70) + 1}`,

    description:
      `${name} is a demo ${profession.toLowerCase()} professional with ${experience} years of experience.`,

    verified: id % 5 !== 0,

    responseTime: `${5 + (id % 25)} minutes`,

    memberSince: 2020 + (id % 7),

    serviceArea: area,
  };
};

export const workers = professions.flatMap(
  (profession, professionIndex) =>
    Array.from({ length: 50 }, (_, employeeIndex) => {
      const id = professionIndex * 50 + employeeIndex + 1;

      return createWorker(id, profession, employeeIndex);
    })
);

export const totalWorkers = workers.length;

export const totalProfessions = professions.length;

export const professionList = professions;
