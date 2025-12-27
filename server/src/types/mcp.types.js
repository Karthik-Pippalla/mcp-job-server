/*
 * MCP Types
 * Role: Shared type hints (JSDoc) for requests/responses.
 */

/**
 * @typedef {Object} FormFieldRef
 * @property {string} formId
 * @property {string} fieldId
 */

/**
 * @typedef {Object} Action
 * @property {'fill'|'select'|'upload_resume'|'ask_user'|'skip'} type
 * @property {FormFieldRef} [field]
 * @property {string} [profilePath]
 * @property {any} [value]
 * @property {number} confidence
 */

module.exports = {};
