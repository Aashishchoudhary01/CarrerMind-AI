import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

const LOW_TIME_SECONDS = 10;

const Timer = ({ timeLeft, totalTime }) => {
    const percentage = (timeLeft / totalTime) * 100;
    const isLow = timeLeft <= LOW_TIME_SECONDS;

    return (
        <div className="h-20 w-20" role="timer" aria-label={`${timeLeft} seconds remaining`}>
            <CircularProgressbar
                value={percentage}
                text={`${timeLeft}`}
                styles={buildStyles({
                    textSize: '28px',
                    pathColor: isLow ? '#d97706' : '#2563eb',
                    textColor: '#374151',
                    trailColor: '#e5e7eb',
                })}
            />
        </div>
    );
};

export default Timer;
