export default {
  content: ['./index.html','./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        parchment: { 50:'#faf8f4',100:'#f5f0e8',200:'#ede3d0',300:'#e0d0b4',400:'#c9b08a',500:'#b09060',600:'#8a6e42',700:'#6b5232',800:'#4a3822',900:'#2c2114' },
        ink: { 50:'#f4f3f1',100:'#e8e6e1',200:'#d0cdc5',300:'#b0aca0',400:'#88837a',500:'#5c5750',600:'#3d3a34',700:'#2c2825',800:'#1c1a17',900:'#100f0d' },
        sienna: { 50:'#fdf3ed',100:'#fae0cc',200:'#f5c199',300:'#ec9a60',400:'#e07832',500:'#c45e1a',600:'#9e4912',700:'#7a370e',800:'#57280b',900:'#341707' },
        sage: { 50:'#f4f6f2',100:'#e6ebe0',200:'#ccd8c0',300:'#aabf96',400:'#85a06a',500:'#618248',600:'#4a6435',700:'#384d28',800:'#27361c',900:'#172010' },
      },
      fontFamily: {
        serif: ['"Lora"','Georgia','serif'],
        sans: ['"Source Sans 3"','system-ui','sans-serif'],
        mono: ['"Courier Prime"','monospace'],
      },
      boxShadow: {
        book: '2px 4px 12px rgba(44,33,20,0.12),0 1px 3px rgba(44,33,20,0.08)',
        'book-hover': '4px 8px 24px rgba(44,33,20,0.18),0 2px 6px rgba(44,33,20,0.12)',
      },
    },
  },
  plugins: [],
}
