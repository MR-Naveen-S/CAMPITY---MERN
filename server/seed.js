const dotenv = require('dotenv');
const connectDB = require('./config/db');
const User = require('./models/User');
const Task = require('./models/Task');

dotenv.config();

const seedDatabase = async () => {
  try {
    await connectDB();

    await Task.deleteMany({});
    await User.deleteMany({});
    console.log('Cleared existing users and tasks...');

    const users = await User.create([
      {
        name: 'Aarav Sharma',
        email: 'aarav.sharma@campity.edu',
        password: 'password123',
        rollNumber: '22CSE104',
        department: 'Computer Science & Engineering',
        phone: '+91 98765 43210',
        ratingAverage: 4.8,
        ratingCount: 5,
        tasksCompleted: 5,
        monthlyPoints: 145,
      },
      {
        name: 'Priya Nair',
        email: 'priya.nair@campity.edu',
        password: 'password123',
        rollNumber: '22ECE042',
        department: 'Electronics & Communication',
        phone: '+91 98765 43211',
        ratingAverage: 4.9,
        ratingCount: 7,
        tasksCompleted: 7,
        monthlyPoints: 210,
      },
      {
        name: 'Rohan Verma',
        email: 'rohan.verma@campity.edu',
        password: 'password123',
        rollNumber: '23ME019',
        department: 'Mechanical Engineering',
        phone: '+91 98765 43212',
        ratingAverage: 4.5,
        ratingCount: 2,
        tasksCompleted: 2,
        monthlyPoints: 60,
      },
    ]);

    const [aarav, priya, rohan] = users;
    const now = Date.now();
    const hoursFromNow = (h) => new Date(now + h * 60 * 60 * 1000);

    await Task.create([
      {
        title: 'Urgent 10-page Lab Record Printout from Campus Xerox to CSE Block',
        description:
          'Need a 10-page OS Lab record printed (single-sided, spiral bound) from the main Campus Xerox shop and delivered before the 2 PM lab evaluation. PDF will be shared upon approval.',
        reward: '₹40 + 25 pts',
        rewardPoints: 25,
        deadline: hoursFromNow(3),
        category: 'Printout & Delivery',
        pickupLocation: 'Campus Xerox & Printing Shop',
        dropoffLocation: 'CSE Block, Lab 302',
        status: 'OPEN',
        posterId: aarav._id,
        applicants: [
          {
            helperId: priya._id,
            message: 'I am right near the Xerox shop right now, can get this bound and deliver in 15 mins.',
            appliedAt: new Date(now - 10 * 60 * 1000),
          },
        ],
      },
      {
        title: 'Pick up Data Structures reference notebook from Library 2nd Floor',
        description:
          'Left my spiral-bound red DSA notebook on Table 4 near the window on the 2nd floor reading hall. Need someone already in the library to grab it and drop it at Hostel Block B reception.',
        reward: '20 pts + Chocolate Bar',
        rewardPoints: 20,
        deadline: hoursFromNow(5),
        category: 'Errands & Pickup',
        pickupLocation: 'Central Library, 2nd Floor Table 4',
        dropoffLocation: 'Hostel Block B Reception',
        status: 'OPEN',
        posterId: priya._id,
      },
      {
        title: 'Canteen cold coffee & samosa delivery to Project Lab 3',
        description:
          'Stuck debugging our microcontroller project and cannot leave the bench. Looking for someone heading from Main Canteen toward Academic Block C to bring 2 cold coffees and 2 samosas (UPI on delivery).',
        reward: '₹30 Tip + 15 pts',
        rewardPoints: 15,
        deadline: hoursFromNow(2),
        category: 'Errands & Pickup',
        pickupLocation: 'Main Campus Canteen',
        dropoffLocation: 'C-Block, Project Lab 3',
        status: 'OPEN',
        posterId: rohan._id,
      },
      {
        title: 'Help format 14-slide IEEE seminar PPT & fix diagram alignment',
        description:
          'Have all the raw content and screenshots ready in a draft deck, just need someone good with clean slide layouts and consistent typography to polish it before tomorrow morning.',
        reward: '50 pts + Canteen Treat',
        rewardPoints: 50,
        deadline: hoursFromNow(14),
        category: 'Academic & Notes Help',
        pickupLocation: 'Remote / Online',
        dropoffLocation: 'Share via Campus Email / Drive',
        status: 'OPEN',
        posterId: aarav._id,
      },
      {
        title: 'Debug Python virtualenv & pip PATH issue before viva',
        description:
          'Flask app dependencies were breaking on Windows PowerShell. Needed quick 15-minute troubleshooting before project demo.',
        reward: '35 pts',
        rewardPoints: 35,
        deadline: new Date(now - 24 * 60 * 60 * 1000),
        category: 'Tech Support',
        pickupLocation: 'CSE Seminar Hall Lobby',
        dropoffLocation: 'CSE Seminar Hall Lobby',
        status: 'COMPLETED',
        posterId: rohan._id,
        assignedHelperId: priya._id,
        applicants: [
          {
            helperId: priya._id,
            message: 'Happy to help, I had the exact same PowerShell ExecutionPolicy issue last week.',
            appliedAt: new Date(now - 26 * 60 * 60 * 1000),
          },
        ],
        ratingGiven: 5,
        completedAt: new Date(now - 23 * 60 * 60 * 1000),
      },
    ]);

    console.log('Seeded 3 sample student accounts and 5 campus tasks successfully!');
    console.log('Sample login credentials (password for all: password123):');
    console.log('  - aarav.sharma@campity.edu (22CSE104)');
    console.log('  - priya.nair@campity.edu   (22ECE042)');
    console.log('  - rohan.verma@campity.edu  (23ME019)');

    process.exit(0);
  } catch (error) {
    console.error(`Seed failed: ${error.message}`);
    process.exit(1);
  }
};

seedDatabase();
