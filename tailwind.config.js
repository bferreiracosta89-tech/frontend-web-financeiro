module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink:     '#1A1A1A',
        muted:   '#6B6B66',
        bg:      '#F7F7F5',
        card:    '#FFFFFF',
        border:  '#E5E5E0',
        info:    '#185FA5',
        infoBg:  '#E6F1FB',
        success: '#0F6E56',
        successBg:'#E1F5EE',
        warning: '#BA7517',
        warningBg:'#FAEEDA',
        danger:  '#A32D2D',
        dangerBg:'#FCEBEB',
      }
    }
  },
  plugins: []
};
