import React from 'react';
import { ArrowUp, CornerUpLeft, CornerUpRight, MapPin } from 'lucide-react';
import './NavigationHeader.css';

const getManeuverIcon = (type, modifier, size = 32) => {
  const isLeft = modifier && modifier.includes('left');
  const isRight = modifier && modifier.includes('right');

  switch (type) {
    case 'turn':
      if (isLeft) return <CornerUpLeft size={size} color="white" />;
      if (isRight) return <CornerUpRight size={size} color="white" />;
      break;
    case 'arrive':
      return <MapPin size={size} color="white" />;
    case 'depart':
      return <ArrowUp size={size} color="white" />;
    default:
      if (isLeft) return <CornerUpLeft size={size} color="white" />;
      if (isRight) return <CornerUpRight size={size} color="white" />;
  }
  // Default to straight ahead
  return <ArrowUp size={size} color="white" />;
};

const NavigationHeader = ({ currentStep, nextStep }) => {
  if (!currentStep) return null;

  // Format distance
  let distToNext = '';
  if (currentStep.distance > 1000) {
    distToNext = (currentStep.distance / 1609.34).toFixed(1) + ' mi'; // Approximate miles to match screenshot
  } else {
    distToNext = Math.floor(currentStep.distance * 3.28084) + ' ft'; // feet
  }

  const instructionText = currentStep.name || currentStep.maneuver.instruction || currentStep.maneuver.type;

  return (
    <div className="nav-workspace">
      <div className="nav-header-container">
        {/* Main large green box */}
        <div className="nav-card-main">
          <div className="nav-maneuver-icon">
            {getManeuverIcon(currentStep.maneuver.type, currentStep.maneuver.modifier, 40)}
          </div>
          
          <div className="nav-text-container">
            <div className="nav-distance">{distToNext}</div>
            <div className="nav-street">{instructionText}</div>
          </div>
          
        </div>

        {/* Smaller 'Then' green box underneath */}
        {nextStep && (
          <div className="nav-card-sub">
            <span className="nav-then-text">Then</span>
            {getManeuverIcon(nextStep.maneuver.type, nextStep.maneuver.modifier, 20)}
          </div>
        )}
      </div>
    </div>
  );
};

export default NavigationHeader;
