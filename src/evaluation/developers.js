const developers = [
  {
    _id: "mern",
    skills: ["React", "Node.js", "MongoDB", "Express"],
    about: "Full stack MERN developer",
  },
  {
    _id: "frontend",
    skills: ["React", "Next.js", "TypeScript"],
    about: "Frontend web application developer",
  },
  {
    _id: "backend",
    skills: ["Node.js", "Express", "MongoDB"],
    about: "JavaScript backend API developer",
  },
  {
    _id: "devops",
    skills: ["Docker", "Kubernetes", "Azure"],
    about: "Cloud infrastructure and CI/CD engineer",
  },
  {
    _id: "ml",
    skills: ["Python", "PyTorch", "TensorFlow"],
    about: "Machine learning model developer",
  },
  {
    _id: "data",
    skills: ["Python", "Pandas", "SQL"],
    about: "Data analytics engineer",
  },
  {
    _id: "cloud",
    skills: ["AWS", "Terraform", "Docker"],
    about: "Cloud platform engineer",
  },
  {
    _id: "design",
    skills: ["Figma", "UI Design"],
    about: "User interface designer",
  },
];

const queries = [
  {
    name: "MERN developer",
    profile: {
      skills: ["React", "Node.js", "MongoDB"],
      about: "Full stack JavaScript engineer",
    },
    relevance: {
      mern: 3,
      frontend: 2,
      backend: 3,
      devops: 1,
      ml: 0,
      data: 0,
      cloud: 0,
      design: 0,
    },
  },
  {
    name: "Machine learning developer",
    profile: {
      skills: ["Python", "Machine Learning"],
      about: "Builds predictive AI models",
    },
    relevance: {
      mern: 0,
      frontend: 0,
      backend: 0,
      devops: 1,
      ml: 3,
      data: 2,
      cloud: 1,
      design: 0,
    },
  },
  {
    name: "DevOps engineer",
    profile: {
      skills: ["Docker", "Kubernetes", "CI/CD"],
      about: "Cloud deployment automation engineer",
    },
    relevance: {
      mern: 0,
      frontend: 0,
      backend: 1,
      devops: 3,
      ml: 0,
      data: 0,
      cloud: 3,
      design: 0,
    },
  },
];

module.exports = {
  developers,
  queries,
};
