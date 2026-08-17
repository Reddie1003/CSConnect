// Edit the values below to customize the site without touching any other code.

module.exports = {
  SITE_NAME: "Career Spark Connect",
  ORG_NAME: "The Success Journey / TSJ Multi-Resources",

  // The list of counseling programs participants can be registered under.
  // Add or remove lines here any time — the whole site updates automatically.
  SERVICES: [
    "Career Suitability Assessment",
    "Resume & CV Coaching",
    "Interview Preparation",
    "Career Planning & Road-mapping",
    "Skill Upgrade Coaching",
    "Career Transition Support"
  ],

  // A fixed set of common career-counseling-clinic ranks for admin accounts.
  ADMIN_RANKS: [
    "Main Administrator",
    "Lead Career Counselor",
    "Career Counselor",
    "Assistant Counselor",
    "Intern Counselor",
    "Program Coordinator",
    "Client Relations Officer",
    "Data & Records Officer",
  ],

  // Fixed option lists for the Assessment Summary form.
  ASSESSMENT: {
    PERSONALITY_DIMENSIONS: [
      { key: "EI", options: ["Introvert", "Extrovert"] },
      { key: "SN", options: ["Sensing", "iNtuitive"] },
      { key: "TF", options: ["Thinking", "Feeling"] },
      { key: "JP", options: ["Judging (Organized)", "Perceiving (Spontaneous)"] },
    ],
    INTERESTS: ["Social", "Artistic", "Investigative", "Enterprising", "Conventional", "Realistic"],
    MOTIVATORS: [
      "Creativity",
      "Social Service",
      "Continuous Learning",
      "High Paced Environment",
      "Structured Work Environment",
      "Adventure",
      "Independence",
    ],
    LEARNING_STYLES: [
      "Kinesthetic Learning",
      "Auditory Learning",
      "Read & Write Learning",
      "Visual Learning",
    ],
    CLUSTERS: [
      "Human Services",
      "Media and Communication",
      "Education and Training",
      "Creative Arts & Design",
      "Marketing & Advertising",
      "Architecture and Construction",
      "Health Sciences",
      "Legal Services",
      "Hospitality and Tourism",
      "Bioscience and Research",
      "Government Services",
      "Business Management",
      "Agriculture",
      "Information Technology",
      "Public Safety and Security",
      "Sports & Physical Activities",
      "Accounting and Finance",
      "Science, Maths and Engineering",
      "Logistics and Transportation",
      "Manufacturing",
    ],
    DEFAULT_SKILLS: [
      "Numerical Ability",
      "Logical Ability",
      "Verbal Ability",
      "Administrative and Organizing Skills",
      "Spatial & Visualization Ability",
      "Leadership & Decision Making Skills",
      "Social & Co-operation Skills",
      "Mechanical Abilities",
    ],
  },
};
