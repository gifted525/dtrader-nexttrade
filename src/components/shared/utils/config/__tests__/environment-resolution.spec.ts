import { resolveDerivEnvironment } from '../config';

describe('resolveDerivEnvironment', () => {
    it('honours an explicit production environment', () => {
        expect(resolveDerivEnvironment('production', 'preview.manus.computer')).toBe('production');
    });

    it.each(['preview', 'staging'])('honours an explicit %s environment', configuredValue => {
        expect(resolveDerivEnvironment(configuredValue, 'preview.manus.computer')).toBe('staging');
    });

    it('keeps localhost development on staging when the value is missing', () => {
        expect(resolveDerivEnvironment('', 'localhost:4003')).toBe('staging');
    });

    it('defaults hosted environments to production when the value is malformed', () => {
        expect(resolveDerivEnvironment('unexpected-deployment-token', 'preview.manus.computer')).toBe('production');
    });
});
