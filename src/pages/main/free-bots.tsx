import { useState } from 'react';
import Text from '@/components/shared_ui/text';
import { DBOT_TABS } from '@/constants/bot-contents';
import { load, save_types } from '@/external/bot-skeleton';
import dollarDifferXml from '@/xml/free-bot-dollar-differ.xml';
import efixXml from '@/xml/free-bot-efix.xml';
import hyperV2Xml from '@/xml/free-bot-hyper-v2.xml';
import killerDigitXml from '@/xml/free-bot-killer-digit.xml';
import over3ComplexXml from '@/xml/free-bot-over-3-complex.xml';
import { localize } from '@deriv-com/translations';

type FreeBot = {
    id: string;
    title: string;
    image: string;
    imageAlt: string;
    market: string;
    contract: string;
    stake: string;
    description: string;
    xml: string;
};

const free_bots: FreeBot[] = [
    {
        id: 'hyper-v2',
        title: 'Hyper V2',
        image: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Screenshot%202026-12-15%20170801-btQch5RltmXQ8U8eKLJXUWFHRca1QK.png',
        imageAlt: 'Hyper V2 artwork with a rocket launching through blue light',
        market: 'Volatility 10 (1s)',
        contract: 'Digit Over / Under',
        stake: '5',
        description: 'Prompts you for an entry digit and includes a 2× Martingale progression.',
        xml: hyperV2Xml,
    },
    {
        id: 'dollar-differ',
        title: 'Dollar Differ Bot',
        image: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Screenshot%202026-12-15%20170814-bVOyvW3AW3cqWm1ggkE3SelE5aRvkC.png',
        imageAlt: 'Dollar Differ Bot artwork with a stack of cash and a gold dollar sign',
        market: 'Volatility 10 (1s)',
        contract: 'Digit Differs',
        stake: '2',
        description: 'Looks for repeated adjacent last digits before entering a Digit Differs trade.',
        xml: dollarDifferXml,
    },
    {
        id: 'efix',
        title: 'EFIX Bot',
        image: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Screenshot%202026-12-15%20170827-9aNtSRM4Ywk6J8MahfQW174BLiJ4si.png',
        imageAlt: 'EFIX Bot artwork with a gear and rising chart',
        market: 'Volatility 25 (1s)',
        contract: 'Digit Over / Under',
        stake: '0.5',
        description: 'Alternates over/under signals with a configured 15 stop-loss and 500 profit target.',
        xml: efixXml,
    },
    {
        id: 'killer-digit',
        title: 'Killer Digit',
        image: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Screenshot%202026-12-15%20170837-mGEReDH6tJj3peil1v0LEC0jNoiwfA.png',
        imageAlt: 'Killer Digit artwork with a red target reticle',
        market: 'Volatility 10 (1s)',
        contract: 'Digit Over',
        stake: '20',
        description: 'Cycles Digit Over predictions across the digit sequence 2, 4, 5, 6, and 7.',
        xml: killerDigitXml,
    },
    {
        id: 'over-3-complex',
        title: 'Over 3 Complex Bot',
        image: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Screenshot%202026-12-15%20170849-hk9v822cElSfAAKQ2ka4YkNgwFI6So.png',
        imageAlt: 'Over 3 Complex Bot artwork with a bright green rising chart',
        market: 'Volatility 50 (1s)',
        contract: 'Digit Over 3',
        stake: '300',
        description: 'Trades Digit Over 3 with 600 profit and loss limits configured in the file.',
        xml: over3ComplexXml,
    },
];

type FreeBotCardProps = {
    bot: FreeBot;
    is_loading: boolean;
    is_busy: boolean;
    on_load: (bot: FreeBot) => void;
};

const FreeBotCard = ({ bot, is_loading, is_busy, on_load }: FreeBotCardProps) => (
    <article className='free-bot-card'>
        <img className='free-bot-card__image' src={bot.image} alt={bot.imageAlt} loading='lazy' />
        <div className='free-bot-card__details'>
            <Text as='h2' color='prominent' size='s' weight='bold' className='free-bot-card__title'>
                {localize(bot.title)}
            </Text>
            <Text as='p' color='less-prominent' size='xs' className='free-bot-card__description'>
                {localize(bot.description)}
            </Text>
        </div>
        <button
            className='free-bot-card__button'
            type='button'
            onClick={() => on_load(bot)}
            disabled={is_busy}
        >
            {is_loading ? localize('Loading...') : localize('Load bot')}
        </button>
    </article>
);

type FreeBotsProps = {
    handleTabChange: (tabIndex: number) => void;
};

const FreeBots = ({ handleTabChange }: FreeBotsProps) => {
    const [loading_bot_id, setLoadingBotId] = useState('');
    const [status_message, setStatusMessage] = useState('');
    const [search_value, setSearchValue] = useState('');
    const filtered_bots = free_bots.filter(bot => bot.title.toLowerCase().includes(search_value.trim().toLowerCase()));

    const waitForBuilderWorkspace = async () => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
            const workspace = window.Blockly?.derivWorkspace;
            if (workspace) return workspace;
            await new Promise(resolve => window.setTimeout(resolve, 100));
        }
        return null;
    };

    const handleLoadBot = async (bot: FreeBot) => {
        setLoadingBotId(bot.id);
        setStatusMessage('');
        handleTabChange(DBOT_TABS.BOT_BUILDER);

        try {
            const workspace = await waitForBuilderWorkspace();
            if (!workspace) {
                setStatusMessage(localize('The bot builder is still loading. Please try again in a moment.'));
                return;
            }

            const result = await load({
                block_string: bot.xml,
                drop_event: null,
                file_name: bot.title,
                strategy_id: null,
                from: save_types.UNSAVED,
                workspace,
                showIncompatibleStrategyDialog: false,
            });

            setStatusMessage(
                result?.error
                    ? localize('This bot could not be loaded. Please try again.')
                    : localize('{{bot}} is ready in the bot builder.', { bot: bot.title })
            );
        } catch {
            setStatusMessage(localize('This bot could not be loaded. Please try again.'));
        } finally {
            setLoadingBotId('');
        }
    };

    return (
        <section className='free-bots' aria-label={localize('Free Bots')}>
            <header className='free-bots__header'>
                <Text as='h1' color='prominent' size='m' weight='bold' className='free-bots__title'>
                    {localize('Free Bots')}
                </Text>
                <Text as='p' color='less-prominent' size='s' className='free-bots__description'>
                    {localize('Pick a strategy to inspect it in the bot builder before you run it.')}
                </Text>
                <p className='free-bots__risk-note'>
                    {localize(
                        'Automated trading involves risk. Review each bot’s stake and limits, and test it on a demo account first. No strategy guarantees profit.'
                    )}
                </p>
            </header>
            <div className='free-bots__search-wrap'>
                <label className='free-bots__search-label' htmlFor='free-bots-search'>
                    {localize('Search free bots')}
                </label>
                <input
                    id='free-bots-search'
                    className='free-bots__search'
                    type='search'
                    value={search_value}
                    onChange={event => setSearchValue(event.target.value)}
                    placeholder={localize('Search by bot name')}
                />
            </div>
            <div className='free-bots__grid'>
                {filtered_bots.map(bot => (
                    <FreeBotCard
                        key={bot.id}
                        bot={bot}
                        is_loading={loading_bot_id === bot.id}
                        is_busy={Boolean(loading_bot_id)}
                        on_load={handleLoadBot}
                    />
                ))}
                {filtered_bots.length === 0 && (
                    <p className='free-bots__empty'>{localize('No free bots match your search.')}</p>
                )}
            </div>
            <p className='free-bots__status' role='status' aria-live='polite'>
                {status_message}
            </p>
        </section>
    );
};

export default FreeBots;
