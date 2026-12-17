const { z } = require("zod");

const resumeSchema = z.object({
  firstName: z.string().max(50),

  lastName: z.string().max(50),

  role: z.string().max(100),

  skills: z.array(z.string().min(1).max(50)).max(20),

  experienceYears: z.number().min(0).max(60).nullable(),

  about: z.string().max(1000),
});

module.exports = { resumeSchema };
