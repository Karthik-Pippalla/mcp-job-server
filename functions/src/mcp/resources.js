/*
 * MCP Resources
 * Role: Define MCP resources that expose data from repositories
 */

const { ProfileRepository } = require('../db/profile.repository');
const { ResumeRepository } = require('../db/resume.repository');
const { ApplicationRepository } = require('../db/application.repository');
const { EventRepository } = require('../db/event.repository');
const { getUserIdFromContext } = require('./auth');

/**
 * Parse resource URI and extract parameters
 */
function parseResourceUri(uri) {
  if (uri.startsWith('profile://user/')) {
    const userId = uri.replace('profile://user/', '');
    return { type: 'profile', userId };
  }
  
  if (uri.startsWith('resume://')) {
    const resumeId = uri.replace('resume://', '');
    return { type: 'resume', resumeId };
  }
  
  if (uri.startsWith('application://')) {
    const applicationId = uri.replace('application://', '');
    return { type: 'application', applicationId };
  }
  
  if (uri.startsWith('plan://')) {
    const planId = uri.replace('plan://', '');
    return { type: 'plan', planId };
  }
  
  if (uri.startsWith('events://user/')) {
    const userId = uri.replace('events://user/', '');
    return { type: 'events', userId };
  }
  
  return null;
}

/**
 * Register all MCP resources
 */
function registerResources(server) {
  // List available resources
  server.setRequestHandler('resources/list', async (request) => {
    const context = request.context || {};
    const userId = await getUserIdFromContext(context);
    
    const resources = [];
    
    if (userId) {
      // User-specific resources
      resources.push({
        uri: `profile://user/${userId}`,
        name: 'User Profile',
        description: 'Complete user profile data including contact, experience, education, and skills',
        mimeType: 'application/json',
      });
      
      resources.push({
        uri: `events://user/${userId}`,
        name: 'User Events',
        description: 'Event log history for the authenticated user',
        mimeType: 'application/json',
      });
      
      // Note: Resume and application resources are dynamic and listed when available
    }
    
    return { resources };
  });
  
  // Read resource content
  server.setRequestHandler('resources/read', async (request) => {
    const { uri } = request.params;
    const context = request.context || {};
    const parsed = parseResourceUri(uri);
    
    if (!parsed) {
      return {
        contents: [
          {
            uri,
            mimeType: 'text/plain',
            text: `Invalid resource URI: ${uri}`,
          },
        ],
        isError: true,
      };
    }
    
    try {
      if (parsed.type === 'profile') {
        const userId = parsed.userId || await getUserIdFromContext(context);
        
        if (!userId) {
          return {
            contents: [
              {
                uri,
                mimeType: 'text/plain',
                text: 'User ID is required. Please provide userId in URI or authenticate with a session token.',
              },
            ],
            isError: true,
          };
        }
        
        const profile = await ProfileRepository.getByUserId(userId);
        
        if (!profile) {
          return {
            contents: [
              {
                uri,
                mimeType: 'application/json',
                text: JSON.stringify({ status: 'not_found', message: 'Profile not found' }),
              },
            ],
          };
        }
        
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(profile, null, 2),
            },
          ],
        };
      }
      
      if (parsed.type === 'resume') {
        const resume = await ResumeRepository.getById(parsed.resumeId);
        
        if (!resume) {
          return {
            contents: [
              {
                uri,
                mimeType: 'application/json',
                text: JSON.stringify({ status: 'not_found', message: 'Resume not found' }),
              },
            ],
          };
        }
        
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(resume, null, 2),
            },
          ],
        };
      }
      
      if (parsed.type === 'application') {
        const userId = await getUserIdFromContext(context);
        
        if (!userId) {
          return {
            contents: [
              {
                uri,
                mimeType: 'text/plain',
                text: 'Authentication required to access application resources.',
              },
            ],
            isError: true,
          };
        }
        
        // Note: ApplicationRepository doesn't have getById, so we'd need to add it
        // For now, return a placeholder
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify({ status: 'not_implemented', message: 'Application resource reading not yet implemented' }),
            },
          ],
        };
      }
      
      if (parsed.type === 'plan') {
        const userId = await getUserIdFromContext(context);
        
        if (!userId) {
          return {
            contents: [
              {
                uri,
                mimeType: 'text/plain',
                text: 'Authentication required to access plan resources.',
              },
            ],
            isError: true,
          };
        }
        
        const plan = await ApplicationRepository.getPlan(parsed.planId, userId);
        
        if (!plan) {
          return {
            contents: [
              {
                uri,
                mimeType: 'application/json',
                text: JSON.stringify({ status: 'not_found', message: 'Plan not found' }),
              },
            ],
          };
        }
        
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(plan, null, 2),
            },
          ],
        };
      }
      
      if (parsed.type === 'events') {
        const userId = parsed.userId || await getUserIdFromContext(context);
        
        if (!userId) {
          return {
            contents: [
              {
                uri,
                mimeType: 'text/plain',
                text: 'User ID is required. Please provide userId in URI or authenticate with a session token.',
              },
            ],
            isError: true,
          };
        }
        
        const events = await EventRepository.getByUserId(userId, 100);
        
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(events, null, 2),
            },
          ],
        };
      }
      
      return {
        contents: [
          {
            uri,
            mimeType: 'text/plain',
            text: `Unknown resource type: ${parsed.type}`,
          },
        ],
        isError: true,
      };
    } catch (error) {
      return {
        contents: [
          {
            uri,
            mimeType: 'text/plain',
            text: `Error reading resource: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  });
}

module.exports = { registerResources, parseResourceUri };

