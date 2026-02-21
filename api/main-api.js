// This code is the main API we will follow on all APIs
const connection = require('../db');
const Joi = require('joi'); // Added for strict schema validation

/**
 * Utility function for sending standardized error responses and logging securely.
 */
const sendError = (res, statusCode, message, error = null) => {
    if (error) {
        console.error(`[Server Error]: ${message}`, error.message || error);
    }
    return res.status(statusCode).json({ success: false, message: message });
};

// Promisify the connection for async/await usage
const db = connection.promise();

// 1. Explicitly defined columns to prevent SELECT * data leaks
const SELECT_COLUMNS = `
    program_id, organization_id, owner_id, program_name, program_slug, description, 
    policy, reward_policy, min_reward, max_reward, currency, submission_limit_per_day, 
    status, visibility, is_negotiation_enabled, requires_nda, launch_date, closed_at, tags,
    created_at, updated_at
`;

// 2. Strict Input Validation Schema (Prevents bad data & SQL crashing)
const programSchema = Joi.object({
    organization_id: Joi.number().integer().positive().required(),
    owner_id: Joi.number().integer().positive().required(),
    program_name: Joi.string().max(255).required(),
    program_slug: Joi.string().max(255).optional(),
    description: Joi.string().optional(),
    policy: Joi.string().optional(),
    reward_policy: Joi.string().optional(),
    min_reward: Joi.number().min(0).optional(),
    max_reward: Joi.number().min(0).optional(),
    currency: Joi.string().length(3).optional(),
    submission_limit_per_day: Joi.number().integer().min(1).optional(),
    status: Joi.string().valid('draft', 'active', 'paused', 'closed').optional(),
    visibility: Joi.string().valid('public', 'private').optional(),
    is_negotiation_enabled: Joi.boolean().optional(),
    requires_nda: Joi.boolean().optional(),
    launch_date: Joi.date().iso().optional(),
    closed_at: Joi.date().iso().optional(),
    tags: Joi.string().optional()
});

/**
 * Utility function to strictly validate an ID as a numeric string
 */
const isValidId = (id) => id !== undefined && id !== null && /^\d+$/.test(id.toString());

// ==========================================================
// * GET ALL - Retrieve all programs (Separated from Get One)
// ==========================================================
exports.getAllPrograms = async (req, res) => {
    try {
        // Pagination to prevent DoS
        const limit = Math.max(1, parseInt(req.query.limit, 10) || 50);
        const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);

        // Excludes soft-deleted records (deleted_at IS NULL)
        const query = `SELECT ${SELECT_COLUMNS} FROM program WHERE deleted_at IS NULL LIMIT ? OFFSET ?`;
        const [result] = await db.query(query, [limit, offset]);
        
        return res.status(200).json({ success: true, data: result, limit, offset });
    } catch (err) {
        return sendError(res, 500, "Internal Server Error while retrieving programs.", err);
    }
};

// ==========================================================
// * GET ONE - Retrieve specific program
// ==========================================================
exports.getProgramById = async (req, res) => {
    try {
        const idParam = req.params.id; // Now strictly a URL param

        if (!isValidId(idParam)) {
            return sendError(res, 400, "Validation Error: ID must be strictly numeric.");
        }

        const program_id = parseInt(idParam, 10);
        const query = `SELECT ${SELECT_COLUMNS} FROM program WHERE program_id = ? AND deleted_at IS NULL`;
        const [result] = await db.query(query, [program_id]);

        if (!result || result.length === 0) {
            return sendError(res, 404, "Program not found or has been removed.");
        }

        return res.status(200).json({ success: true, data: result[0] });
    } catch (err) {
        return sendError(res, 500, "Internal Server Error while retrieving program.", err);
    }
};

// ==========================================================
// * POST - Create new program
// ==========================================================
exports.createProgram = async (req, res) => {
    console.log("Program POST Request Received");

    try {
        // Joi strict validation replaces manual if/else checks
        const { error, value } = programSchema.validate(req.body, { stripUnknown: true });
        
        if (error) {
            return sendError(res, 400, `Validation Error: ${error.details[0].message}`);
        }

        const keys = Object.keys(value);
        const values = Object.values(value);
        const placeholders = keys.map(() => '?').join(', ');

        const query = `INSERT INTO program (${keys.join(', ')}) VALUES (${placeholders})`;
        const [result] = await db.query(query, values);

        console.log(`Program Added Successfully. ID: ${result.insertId}`);
        return res.status(201).json({
            success: true,
            message: `Program Added Successfully`,
            data: { program_id: result.insertId }
        });
    } catch (err) {
        return sendError(res, 500, "Internal Server Error during program creation.", err);
    }
};

// ==========================================================
// * PUT - Update program
// ==========================================================
exports.updateProgram = async (req, res) => {
    console.log("Program PUT Request Received");

    try {
        const idParam = req.params.id;
        const userId = req.user?.id; // Assumes auth middleware sets this

        if (!isValidId(idParam)) return sendError(res, 400, "Validation Error: ID must be strictly numeric.");
        if (!userId) return sendError(res, 401, "Unauthorized: User must be authenticated to update.");

        const program_id = parseInt(idParam, 10);

        // Validate partial inputs (makes all fields optional for PUT)
        const partialSchema = programSchema.fork(Object.keys(programSchema.describe().keys), (schema) => schema.optional());
        const { error, value } = partialSchema.validate(req.body, { stripUnknown: true });

        if (error) return sendError(res, 400, `Validation Error: ${error.details[0].message}`);
        if (Object.keys(value).length === 0) return sendError(res, 400, "Validation Error: No valid fields provided for update.");

        const updates = [];
        const values = [];

        for (const [key, val] of Object.entries(value)) {
            updates.push(`${key} = ?`);
            values.push(val);
        }

        // Add explicit timestamp update
        updates.push(`updated_at = NOW()`);

        // Security: Ensure resource is owned by the requester and not soft-deleted
        const query = `UPDATE program SET ${updates.join(', ')} WHERE program_id = ? AND owner_id = ? AND deleted_at IS NULL`;
        values.push(program_id, userId); 

        const [result] = await db.query(query, values);

        if (result.affectedRows === 0) {
            return sendError(res, 404, "No record found with that ID or you do not have permission to update it.");
        }

        return res.status(200).json({ success: true, message: `Program updated successfully.` });
    } catch (err) {
        return sendError(res, 500, "Internal Server Error during program update.", err);
    }
};

// ==========================================================
// * DELETE - Remove program (Soft Delete)
// ==========================================================
exports.deleteProgram = async (req, res) => {
    try {
        const idParam = req.params.id;
        const userId = req.user?.id;

        if (!isValidId(idParam)) return sendError(res, 400, "Validation Error: ID must be strictly numeric.");
        if (!userId) return sendError(res, 401, "Unauthorized: User must be authenticated to delete.");

        const program_id = parseInt(idParam, 10);

        // SOFT DELETE: We do not use "DELETE FROM". We update `deleted_at`.
        const query = `
            UPDATE program 
            SET deleted_at = NOW(), updated_at = NOW() 
            WHERE program_id = ? AND owner_id = ? AND deleted_at IS NULL
        `;
        const [result] = await db.query(query, [program_id, userId]);

        if (result.affectedRows === 0) {
            return sendError(res, 404, "No record found, it was already deleted, or you do not have permission.");
        }

        return res.status(200).json({ success: true, message: `Program deleted successfully.` });
    } catch (err) {
        return sendError(res, 500, "Internal Server Error during program deletion.", err);
    }
};