import {FIGURES} from '../engine.js';
export const $=(selector,root=document)=>root.querySelector(selector);
export const fmt=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
export const num=n=>fmt.format(n);
export const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const icon=name=>'<span class="icon" aria-hidden="true" style="--symbol:url(./art/i-'+name+'.png)"></span>';
export const art=(id,cls='')=>'<img class="'+cls+'" src="./art/'+id+(/^(?:rival-(?:[4-9]|1[0-2])|prestige-\d+)$/.test(id)?'.svg':'.png')+'" alt="" width="112" height="112" draggable="false">';
export const smallArt=i=>art(FIGURES[i].id,'mini-art');
export const attr=(key,value)=>key+'="'+escapeHTML(value)+'"';
export const progress=(value,max,label,extra='')=>'<progress '+attr('aria-label',label)+' value="'+Math.min(max,value)+'" max="'+max+'" class="'+extra+'"></progress>';
export const button=(label,action,options={})=>'<button type="button" class="button '+(options.class??'')+'" data-action="'+action+'" '+(options.data??'')+(options.disabled?' disabled':'')+'>'+label+'</button>';
export const resultName={1:'Sieg',0:'Unentschieden','-1':'Niederlage'};
export const resultClass={1:'win',0:'draw','-1':'loss'};

export const heading=(title,desc,actions='')=>'<div class="heading"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+actions+'</div>';
