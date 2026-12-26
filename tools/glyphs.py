# Builds src/ui/glyphs.ts from Kenney's Input Prompts pack (CC0).
# Usage: python tools/glyphs.py "<unzipped Input Prompts folder>"
import re,io,os,sys
src=sys.argv[1]; out=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(__file__),'..','src','ui','glyphs.ts')
K=src+'/Keyboard & Mouse/Vector/'; X=src+'/Xbox Series/Vector/'; P=src+'/PlayStation Series/Vector/'
want={
 # keyboard
 **{c:K+'keyboard_%s.svg'%c for c in 'adwefgsklqrh'},
 'tab':K+'keyboard_tab.svg','shift':K+'keyboard_shift.svg','space':K+'keyboard_space.svg','esc':K+'keyboard_escape.svg',
 'left':K+'keyboard_arrow_left.svg','right':K+'keyboard_arrow_right.svg','up':K+'keyboard_arrow_up.svg','down':K+'keyboard_arrow_down.svg',
 # Xbox layout, also used for unknown pads
 'x_move':X+'xbox_stick_l_horizontal.svg','x_a':X+'xbox_button_color_a.svg','x_b':X+'xbox_button_color_b.svg','x_x':X+'xbox_button_color_x.svg','x_y':X+'xbox_button_color_y.svg',
 'x_lb':X+'xbox_lb.svg','x_rb':X+'xbox_rb.svg','x_start':X+'xbox_button_menu.svg','x_back':X+'xbox_button_view.svg',
 # PlayStation layout
 'p_move':P+'playstation_stick_l_horizontal.svg','p_a':P+'playstation_button_color_cross.svg','p_b':P+'playstation_button_color_circle.svg','p_x':P+'playstation_button_color_square.svg','p_y':P+'playstation_button_color_triangle.svg',
 'p_lb':P+'playstation_trigger_l1.svg','p_rb':P+'playstation_trigger_r1.svg','p_start':P+'playstation5_button_options.svg','p_back':P+'playstation5_button_create.svg',
}
rows=[]
for k,f in want.items():
 s=io.open(f,encoding='utf-8').read()
 assert 'width="64" height="64"' in s,f
 body=re.search(r'<g>(.*)</g>\s*</svg>',s,re.S).group(1)
 body=re.sub(r'\s+',' ',body).strip().replace('> <','><')
 body=body.replace(' stroke="none"','').replace('fill="#FFFFFF"','fill="currentColor"')
 assert "'" not in body and '<image' not in body and '<script' not in body,f
 rows.append(" %s:'%s',"%(k if re.match(r'^[a-z_]+$',k) else repr(k),body))
head="""// Button and key glyphs from Kenney's Input Prompts 1.5A (CC0, www.kenney.nl), one 64x64 drawing each.
// Generated from the pack's Vector folder; white fills became currentColor so a glyph takes its player's colour.
// Regenerate with tools/glyphs.py instead of editing by hand.
"""
tail="""
export type Glyph=keyof typeof art
export const drawn=(k:string):k is Glyph=>Object.hasOwn(art,k)
export const glyph=(k:Glyph,label:string)=>'<svg class="glyph" viewBox="0 0 64 64" role="img" aria-label="'+label+'">'+art[k]+'</svg>'
"""
io.open(out,'w',encoding='utf-8',newline='\n').write(head+'const art={\n'+'\n'.join(rows)+'\n}'+tail)
print(len(rows),os.path.getsize(out))
