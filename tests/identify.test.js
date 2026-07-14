const request = require('supertest');
const express = require('express');
const identifyRouter = require('../routers/identify.routes');
const identifyService = require('../services/identify.services');

require('dotenv').config();

jest.mock('../services/identify.services');

const app = express();
app.use(express.json());
app.use('/', identifyRouter);

describe('POST /identify', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns status 200 and creates a new primary contact', async () => {
        const mockPayload = {
            contact: {
                primaryContactId: 1,
                emails: ['newcustomer@example.com'],
                phoneNumbers: ['1234567890'],
                secondaryContactIds: [],
            },
        };

        identifyService.identifyContact.mockResolvedValue(mockPayload);

        const response = await request(app).post('/identify').send({
            email: 'newcustomer@example.com',
            phoneNumber: '1234567890',
        });

        expect(response.status).toBe(200);
        expect(response.body).toEqual(mockPayload);
        expect(identifyService.identifyContact).toHaveBeenCalledWith({
            email: 'newcustomer@example.com',
            phoneNumber: '1234567890',
        });
    });

    it('returns status 200 and consolidates existing contacts', async () => {
        const mockPayload = {
            contact: {
                primaryContactId: 1,
                emails: ['existing@example.com', 'newemail@example.com'],
                phoneNumbers: ['1234567890', '0987654321'],
                secondaryContactIds: [2],
            },
        };

        identifyService.identifyContact.mockResolvedValue(mockPayload);

        const response = await request(app)
            .post('/identify')
            .send({ email: 'newemail@example.com', phoneNumber: '0987654321' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual(mockPayload);
        expect(identifyService.identifyContact).toHaveBeenCalledWith({
            email: 'newemail@example.com',
            phoneNumber: '0987654321',
        });
    });

    it('returns status 400 when both email and phoneNumber are missing', async () => {
        identifyService.identifyContact.mockImplementation(() => {
            const error = new Error('Bad Request');
            error.statusCode = 400;
            throw error;
        });

        app.use((err, req, res, next) => {
            const status = err.statusCode || 500;
            res.status(status).json({ error: err.message });
        });

        const response = await request(app).post('/identify').send({});

        expect(response.status).toBe(400);
    });
});
