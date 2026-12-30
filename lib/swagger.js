const bearerAuth = {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'Better Auth session token',
};

export const getDocs = () => ({
  openapi: '3.0.0',
  info: {
    title: 'Authentication and Authorization API',
    version: '1.0.0',
    description: 'Next.js API protected by Better Auth authentication and role-based authorization.',
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: { bearerAuth },
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Database Connection Check' },
    { name: 'Authentication' },
    { name: 'Profile' },
    { name: 'Roles' },
    { name: 'Administration' },
  ],
   paths: {
    '/api/v1/health': {
      get: {
        tags: ['Database Connection Check'],
        summary: 'Check PostgreSQL database connection',
        description: 'Runs a PostgreSQL query and returns the current database and server time.',
        security: [],
        responses: {
          200: {
            description: 'Database connection successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['connected', 'message', 'database', 'serverTime'],
                  properties: {
                    connected: { type: 'boolean', enum: [true] },
                    message: { type: 'string', example: 'PostgreSQL connected successfully!' },
                    database: { type: 'string', example: 'betterauth' },
                    serverTime: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
          500: {
            description: 'Database connection failed',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['connected', 'message', 'error'],
                  properties: {
                    connected: { type: 'boolean', enum: [false] },
                    message: { type: 'string', example: 'Failed to connect to PostgreSQL' },
                    error: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a user',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', format: 'password', minLength: 8 },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Registered' }, 400: { description: 'Invalid input' } },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Log in',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', format: 'password' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Returns a bearer token and user' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/api/v1/auth/logout': {
      post: {
        tags: ['Authentication'],
        summary: 'Log out the current session',
        description: 'Send the refreshToken returned by login as a Bearer token. No user ID or user details are required.',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Logged out' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/api/v1/auth/refresh': {
      post: {
        tags: ['Authentication'],
        summary: 'Create a new access token',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: {
                  refreshToken: { type: 'string', description: 'Session refresh token returned by login' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'New access token' }, 401: { description: 'Session expired' } },
      },
    },
    '/api/v1/profile': {
      get: {
        tags: ['Profile'],
        summary: 'Get the current user',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Current user' }, 401: { description: 'Unauthorized' } },
      },
      patch: {
        tags: ['Profile'],
        summary: 'Update the current user',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  phone: { type: 'string' },
                  address: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated user' }, 400: { description: 'Invalid input' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/api/v1/roles': {
      get: {
        tags: ['Roles'],
        summary: 'List available roles',
        description: 'Requires the admin or manager role.',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Role list' }, 401: { description: 'Unauthorized' }, 403: { description: 'Forbidden' } },
      },
    },
    '/api/v1/admin/users': {
      get: {
        tags: ['Administration'],
        summary: 'List users',
        description: 'Requires the admin or manager role.',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'User list' }, 401: { description: 'Unauthorized' }, 403: { description: 'Forbidden' } },
      },
    },
    '/api/v1/admin/users/{id}': {
      patch: {
        tags: ['Administration'],
        summary: 'Update a user role or ban status',
        description: 'Requires the admin role.',
        security: [{ bearerAuth: [] }],
        parameters: [{
          name: 'id',
          in: 'path',
          required: true,
          description: 'Only the user ID. For example: wGtLNKyNwe2ebQj7iGYGUtSYHrpQ2F6x',
          example: 'wGtLNKyNwe2ebQj7iGYGUtSYHrpQ2F6x',
          schema: { type: 'string' },
        }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  role: { type: 'string', enum: ['user', 'manager', 'admin'] },
                  banned: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated' }, 400: { description: 'Invalid input' }, 401: { description: 'Unauthorized' }, 403: { description: 'Forbidden' } },
      },
    },
  },
});
