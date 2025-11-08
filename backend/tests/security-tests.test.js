const request = require('supertest');

let app, sequelize;

try {
  const appModule = require('../app');
  app = appModule.app;
  sequelize = appModule.sequelize;
} catch (error) {
  console.error('Error importing app:', error.message);
  const expressApp = require('../app');
  app = expressApp;
  sequelize = expressApp.sequelize;
}

if (!app) {
  console.error('ERROR: App could not be imported properly');
  process.exit(1);
}

describe('COMPREHENSIVE OWASP Top 10 Security Tests', () => {
    let server;
    let csrfToken;
    let testPort = 0;

    beforeAll(async () => {
        try {
            server = app.listen(testPort);
            const address = server.address();
            testPort = address.port;
            console.log(`Test server started on port ${testPort}`);
            
            app.set('testPort', testPort);
            
            const testApp = `http://localhost:${testPort}`;
            const response = await request(testApp).get('/api/csrf-token');
            csrfToken = response.body.csrfToken;
            console.log('CSRF token obtained');
        } catch (error) {
            console.error('BeforeAll error:', error.message);
            throw error;
        }
    }, 30000);

    afterAll(async () => {
        try {
            if (server) {
                await new Promise((resolve) => {
                    server.close(() => {
                        console.log('Test server closed');
                        resolve();
                    });
                });
            }
            if (sequelize) {
                await sequelize.close();
                console.log('Database connection closed');
            }
        } catch (error) {
            console.error('AfterAll error:', error.message);
        }
    }, 30000);

    const testRequest = () => {
        return request(`http://localhost:${testPort}`);
    };

    test('Health check should work', async () => {
        const response = await testRequest().get('/api/health');
        expect(response.status).toBe(200);
        expect(response.body.status).toBe('OK');
    });

    test('Should get CSRF token', async () => {
        const response = await testRequest().get('/api/csrf-token');
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('csrfToken');
    });

    test('Should load products', async () => {
        const response = await testRequest().get('/api/products');
        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });

    describe('A1: Injection Prevention', () => {
        test('Should prevent SQL injection in login email', async () => {
            const response = await testRequest()
                .post('/api/login')
                .set('CSRF-Token', csrfToken)
                .send({
                    email: "admin' OR '1'='1",
                    password: "anything"
                });
            expect(response.status).not.toBe(200);
        });
    });

    describe('A2: Broken Authentication', () => {
        test('Should enforce strong password policy', async () => {
            const response = await testRequest()
                .post('/api/register')
                .set('CSRF-Token', csrfToken)
                .send({
                    username: 'testuser',
                    email: 'test@example.com',
                    password: 'weak'
                });
            expect([400, 403]).toContain(response.status);
        });

        test('Should validate email format', async () => {
            const response = await testRequest()
                .post('/api/register')
                .set('CSRF-Token', csrfToken)
                .send({
                    username: 'testuser',
                    email: 'invalid-email',
                    password: 'Test123!'
                });
            expect([400, 403]).toContain(response.status);
        });
    });

    describe('A3: Sensitive Data Exposure', () => {
        test('Should not expose sensitive headers', async () => {
            const response = await testRequest().get('/api/health');
            expect(response.headers['x-powered-by']).toBeUndefined();
            expect(response.headers['server']).toBeUndefined();
        });

        test('Should use security headers', async () => {
            const response = await testRequest().get('/api/health');
            expect(response.headers['x-content-type-options']).toBe('nosniff');
            // Accept both DENY and SAMEORIGIN as both are secure
            expect(['DENY', 'SAMEORIGIN']).toContain(response.headers['x-frame-options']);
        });
    });

    describe('A5: Broken Access Control', () => {
        test('Should validate CSRF tokens', async () => {
            const response = await testRequest()
                .post('/api/register')
                .set('CSRF-Token', 'invalid-token')
                .send({
                    username: 'testuser',
                    email: 'test@example.com',
                    password: 'Test123!'
                });
            expect(response.status).toBe(403);
        });
    });

    describe('A7: XSS Prevention', () => {
        test('Should sanitize user input in registration', async () => {
            const response = await testRequest()
                .post('/api/register')
                .set('CSRF-Token', csrfToken)
                .send({
                    username: '<script>alert("xss")</script>',
                    email: 'xss@example.com',
                    password: 'Test123!'
                });
            expect(response.status).not.toBe(201);
        });
    });
});