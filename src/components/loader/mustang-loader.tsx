import './mustang-loader.scss';

type MustangLoaderProps = {
    message?: string;
};

const MustangLoader = ({ message = 'Starting NEXTTRADE...' }: MustangLoaderProps) => (
    <main
        className='mustang-loader'
        aria-live='polite'
        aria-label='Loading NEXTTRADE'
        style={{
            backgroundImage: "linear-gradient(180deg, rgb(4 3 16 / 58%), rgb(4 3 16 / 80%)), url('/neon-pigwin-loader.png')",
        }}
    >
        <div className='mustang-loader__glow' />
        <div className='mustang-loader__scene'>
            <div className='mustang-loader__cobra' aria-hidden='true'>
                <span className='mustang-loader__cobra-hood'>🐍</span>
                <span className='mustang-loader__cobra-label'>COBRA</span>
            </div>
            <div className='mustang-loader__car' aria-hidden='true'>
                <span className='mustang-loader__car-icon'>🏎️</span>
                <span className='mustang-loader__car-label'>MUSTANG</span>
            </div>
            <div className='mustang-loader__road' />
        </div>
        <div className='mustang-loader__brand'>NEXT<span>TRADE</span></div>
        <p className='mustang-loader__message'>{message}</p>
        <div className='mustang-loader__progress' aria-hidden='true'><span /></div>
    </main>
);

export default MustangLoader;
