import React from 'react';
import { observer } from 'mobx-react-lite';
import DraggableResizeWrapper from '@/components/draggable/draggable-resize-wrapper';
import { DBOT_TABS } from '@/constants/bot-contents';
import { useStore } from '@/hooks/useStore';
import { localize } from '@deriv-com/translations';
import AnalysisToolContent from './analysis-tool-content';
import './analysis-tool.scss';

const AnalysisToolModal = observer(() => {
    const { dashboard } = useStore();
    const { active_tab, is_analysis_tool_modal_visible, setAnalysisToolModalVisibility } = dashboard;

    return (
        <>
            {active_tab === DBOT_TABS.BOT_BUILDER && is_analysis_tool_modal_visible && (
                <DraggableResizeWrapper
                    boundary='.main'
                    header={localize('Analysis Tool')}
                    onClose={setAnalysisToolModalVisibility}
                    modalWidth={900}
                    modalHeight={620}
                    minWidth={420}
                    minHeight={380}
                    enableResizing
                >
                    <div className='analysis-tool-modal__content'>
                        <AnalysisToolContent />
                    </div>
                </DraggableResizeWrapper>
            )}
        </>
    );
});

export default AnalysisToolModal;
