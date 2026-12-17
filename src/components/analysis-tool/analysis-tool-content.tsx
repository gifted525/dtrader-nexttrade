import React from 'react';
import './analysis-tool.scss';

const AnalysisToolContent = () => (
    <iframe
        className='analysis-tool__embed'
        src='https://digit-distribution.base44.app'
        title='Digit Distribution Analysis Tool'
        loading='lazy'
        referrerPolicy='strict-origin-when-cross-origin'
        allowFullScreen
    />
);

export default AnalysisToolContent;
