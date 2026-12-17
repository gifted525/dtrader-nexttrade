import React from 'react';
import { Localize } from '@deriv-com/translations';
import './social-links.scss';

type SocialLinksProps = {
    compact?: boolean;
    dashboard?: boolean;
    onClose?: () => void;
};

const platforms = [
    {
        id: 'whatsapp',
        sticker: '🟢',
        logo: '◉',
        name: 'WhatsApp',
        description: 'Besstrade Support',
        href: 'https://wa.me/447460005062?text=Hello%20Besstrade%20Support',
    },
    {
        id: 'tiktok',
        sticker: '🎵',
        logo: '♪',
        name: 'TikTok',
        description: '@besttrade.site',
        href: 'https://tiktok.com/@besttrade.site',
    },
    {
        id: 'youtube',
        sticker: '▶️',
        logo: '▶',
        name: 'YouTube',
        description: '@Mr.dollarsFX',
        href: 'https://youtube.com/@Mr.dollarsFX',
    },
    {
        id: 'trading-site',
        sticker: '🌐',
        logo: 'N',
        name: 'Trading site',
        description: 'nexttrade.site',
        href: 'https://nexttrade.site',
    },
];

const SocialLinks = ({ compact = false, dashboard = false, onClose }: SocialLinksProps) => (
    <section
        className={`social-links${compact ? ' social-links--compact' : ''}${dashboard ? ' social-links--dashboard' : ''}`}
        aria-label='Social platforms'
    >
        <div className='social-links__header'>
            <div>
                <span className='social-links__eyebrow'>NEXTTRADE COMMUNITY</span>
                <h2><Localize i18n_default_text='Connect with me' /></h2>
            </div>
            {onClose && (
                <button className='social-links__close' type='button' aria-label='Close social platforms' onClick={onClose}>
                    ×
                </button>
            )}
        </div>
        <p className='social-links__intro'>
            <Localize i18n_default_text='Follow, chat, and keep up with the latest trading updates.' />
        </p>
        <div className='social-links__grid'>
            {platforms.map(platform => (
                <a
                    className={`social-links__card social-links__card--${platform.id}`}
                    href={platform.href}
                    key={platform.id}
                    aria-label={platform.name}
                    rel='noopener noreferrer'
                    target='_blank'
                >
                    <span className='social-links__sticker' aria-hidden='true'>{platform.sticker}</span>
                    <span className={`social-links__logo social-links__logo--${platform.id}`} aria-hidden='true'>
                        {platform.logo}
                    </span>
                    <span className='social-links__details'>
                        <strong>{platform.name}</strong>
                        <small>{platform.description}</small>
                    </span>
                    <span className='social-links__arrow' aria-hidden='true'>↗</span>
                </a>
            ))}
        </div>
    </section>
);

export default SocialLinks;
