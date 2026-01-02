/*
 * MCP Prompts
 * Role: Define reusable prompt templates for common operations
 */

/**
 * Register all MCP prompts
 */
function registerPrompts(server) {
  // List available prompts
  server.setRequestHandler('prompts/list', async () => {
    return {
      prompts: [
        {
          name: 'analyze_resume',
          description: 'Analyze a resume file and extract profile information',
          arguments: [
            {
              name: 'resume',
              description: 'Resume metadata object with fileName, size, mimeType, and storageKey',
              required: true,
            },
          ],
        },
        {
          name: 'complete_profile',
          description: 'Complete user profile by identifying missing fields and generating a form',
          arguments: [
            {
              name: 'userId',
              description: 'User ID to check profile status',
              required: true,
            },
          ],
        },
        {
          name: 'detect_fields',
          description: 'Detect and match form fields on a job application page',
          arguments: [
            {
              name: 'page',
              description: 'Page metadata with url and title',
              required: false,
            },
            {
              name: 'forms',
              description: 'Array of form field definitions',
              required: true,
            },
          ],
        },
        {
          name: 'generate_autofill_plan',
          description: 'Generate an autofill plan for a job application',
          arguments: [
            {
              name: 'page',
              description: 'Page metadata with url and title',
              required: false,
            },
            {
              name: 'forms',
              description: 'Array of form field definitions',
              required: true,
            },
          ],
        },
      ],
    };
  });
  
  // Get prompt template
  server.setRequestHandler('prompts/get', async (request) => {
    const { name, arguments: args } = request.params;
    
    if (name === 'analyze_resume') {
      const resume = args?.resume;
      
      if (!resume) {
        return {
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: 'Please provide resume metadata to analyze.',
              },
            },
          ],
          isError: true,
        };
      }
      
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Analyze the resume file "${resume.fileName || 'resume'}" and extract profile information including:
- Contact information (name, email, phone)
- Professional summary
- Work experience (companies, roles, dates, descriptions)
- Education (institutions, degrees, dates)
- Skills (technical and soft skills)
- Any other relevant information

Use the upload_resume tool to process the resume and extract this information.`,
            },
          },
        ],
      };
    }
    
    if (name === 'complete_profile') {
      const userId = args?.userId;
      
      if (!userId) {
        return {
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: 'Please provide a userId to check profile status.',
              },
            },
          ],
          isError: true,
        };
      }
      
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Check the profile status for user ${userId}. If the profile is incomplete, identify missing fields and generate a dynamic form to collect the missing information. Use the get_profile_status tool to check the current status and determine what information is needed.`,
            },
          },
        ],
      };
    }
    
    if (name === 'detect_fields') {
      const forms = args?.forms;
      const page = args?.page;
      
      if (!forms || !Array.isArray(forms)) {
        return {
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: 'Please provide a forms array to detect fields.',
              },
            },
          ],
          isError: true,
        };
      }
      
      const pageInfo = page ? ` on page "${page.title || page.url || 'unknown'}"` : '';
      
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Detect and match form fields${pageInfo}. Analyze the provided forms array and match each field to the user's profile data. Use the detect_application tool to create a field matching plan.`,
            },
          },
        ],
      };
    }
    
    if (name === 'generate_autofill_plan') {
      const forms = args?.forms;
      const page = args?.page;
      
      if (!forms || !Array.isArray(forms)) {
        return {
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: 'Please provide a forms array to generate an autofill plan.',
              },
            },
          ],
          isError: true,
        };
      }
      
      const pageInfo = page ? ` for the job application on "${page.title || page.url || 'unknown'}"` : '';
      
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Generate an autofill plan${pageInfo}. Analyze the form fields, match them to the user's profile, and create a plan with actions to fill the form. Use the detect_application tool to generate the plan.`,
            },
          },
        ],
      };
    }
    
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Unknown prompt: ${name}`,
          },
        },
      ],
      isError: true,
    };
  });
}

module.exports = { registerPrompts };

