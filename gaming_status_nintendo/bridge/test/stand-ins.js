// Stand-ins for the two packages, so tests run without installing them (the
// app builds nxapi from source, in its Docker image). Import this first, and
// anything that uses them with `await import(...)`.

import { registerHooks } from 'node:module';

const SOURCES = {
    mqtt: 'export default {connect() { throw new Error("no broker in tests"); }};',
    nxapi: 'export const addUserAgent = () => {}; export const setClientAuthentication = () => {};',
    'nxapi/coral': `
        export default class CoralApi {}
        export class CoralErrorResponse extends Error {}
        export const CoralStatus = {INVALID_TOKEN: 9404, NSA_NOT_LINKED: 9405, UPGRADE_REQUIRED: 9427};
        export class NintendoAccountSessionAuthorisationCoral {}`,
    'nxapi/nintendo-account': 'export class NintendoAccountAuthErrorResponse extends Error {}',
};

registerHooks({
    resolve(specifier, context, next) {
        const source = SOURCES[specifier];
        if (source === undefined) return next(specifier, context);
        return {url: `data:text/javascript,${encodeURIComponent(source)}`, shortCircuit: true};
    },
});
