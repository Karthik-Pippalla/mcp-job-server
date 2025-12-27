/*
 * ApplicantSchema
 * Role: Define canonical applicant schema for validation and matching.
 */

const ApplicantSchema = {
  name: { first: 'text', last: 'text' },
  contact: { email: 'email', phone: 'tel' },
  location: { city: 'text', country: 'text' },
  experience: 'list',
  education: 'list',
  resume: 'object',
  resumes: 'list',
};

module.exports = { ApplicantSchema };
