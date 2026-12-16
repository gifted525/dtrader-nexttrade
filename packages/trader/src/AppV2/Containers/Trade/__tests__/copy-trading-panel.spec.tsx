import { useMutation, useQuery } from '@deriv/api';
import { useStore } from '@deriv/stores';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import CopyTradingPanel from '../copy-trading-panel';

jest.mock('@deriv/api', () => ({
    useMutation: jest.fn(),
    useQuery: jest.fn(),
}));

jest.mock('@deriv/stores', () => ({
    useStore: jest.fn(),
}));

jest.mock('@deriv-com/translations', () => ({
    Localize: ({ i18n_default_text }: { i18n_default_text: string }) => <>{i18n_default_text}</>,
}));

const mockUseMutation = useMutation as jest.Mock;
const mockUseQuery = useQuery as jest.Mock;
const mockUseStore = useStore as jest.Mock;

const mockStartCopy = jest.fn();
const mockStopCopy = jest.fn();
const mockRefetch = jest.fn();

const renderPanel = () => render(<CopyTradingPanel />);

describe('CopyTradingPanel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockUseStore.mockReturnValue({
            client: {
                currency: 'USD',
                is_logged_in: true,
                loginid: 'CR12345',
            },
        });
        mockUseQuery.mockReturnValue({
            data: { copytrading_list: { traders: [] } },
            error: null,
            isFetching: false,
            isLoading: false,
            refetch: mockRefetch,
        });
        mockUseMutation.mockImplementation((name: string) => ({
            mutateAsync: name === 'copy_start' ? mockStartCopy : mockStopCopy,
        }));
        mockStartCopy.mockResolvedValue({ copy_start: 1 });
        mockStopCopy.mockResolvedValue({ copy_stop: 1 });
        mockRefetch.mockResolvedValue({});
    });

    it('starts copying with the selected per-trader maximum stake', async () => {
        renderPanel();

        fireEvent.change(screen.getByLabelText('Source trader API token'), { target: { value: 'leader-token' } });
        fireEvent.change(screen.getByLabelText(/Maximum stake per copied trade/), { target: { value: '3.5' } });
        fireEvent.click(screen.getByRole('button', { name: 'Start copying' }));

        await waitFor(() =>
            expect(mockStartCopy).toHaveBeenCalledWith({
                payload: {
                    copy_start: 'leader-token',
                    max_trade_stake: 3.5,
                    loginid: 'CR12345',
                },
            })
        );
        expect(screen.getByLabelText('Source trader API token')).toHaveValue('');
        expect(screen.getByText('Copy trading is now active for this trader.')).toBeInTheDocument();
    });

    it('prevents adding a 21st trader', () => {
        mockUseQuery.mockReturnValue({
            data: {
                copytrading_list: {
                    traders: Array.from({ length: 20 }, (_, index) => ({ loginid: `CR${index}` })),
                },
            },
            error: null,
            isFetching: false,
            isLoading: false,
            refetch: mockRefetch,
        });

        renderPanel();

        expect(screen.getByRole('button', { name: 'Connection limit reached' })).toBeDisabled();
        expect(screen.getByLabelText('Source trader API token')).toBeDisabled();
        expect(screen.getByText('20 / 20 connections')).toBeInTheDocument();
    });

    it('stops a connected trader using the in-memory token from Deriv', async () => {
        mockUseQuery.mockReturnValue({
            data: {
                copytrading_list: {
                    traders: [{ loginid: 'CR67890', max_trade_stake: 4, token: 'deriv-leader-token' }],
                },
            },
            error: null,
            isFetching: false,
            isLoading: false,
            refetch: mockRefetch,
        });

        renderPanel();
        fireEvent.click(screen.getByRole('button', { name: 'Stop copying CR67890' }));

        await waitFor(() =>
            expect(mockStopCopy).toHaveBeenCalledWith({
                payload: {
                    copy_stop: 'deriv-leader-token',
                    loginid: 'CR12345',
                },
            })
        );
    });

    it('requires an authenticated trading account', () => {
        mockUseStore.mockReturnValue({
            client: {
                currency: 'USD',
                is_logged_in: false,
                loginid: null,
            },
        });

        renderPanel();

        expect(screen.getByText('Connect a trading account')).toBeInTheDocument();
        expect(screen.queryByLabelText('Trader API token')).not.toBeInTheDocument();
    });
});
