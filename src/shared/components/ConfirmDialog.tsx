import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import './ConfirmDialog.css'

interface ConfirmDialogProps {title:string;message:string;className?:string;icon?:ReactNode;children?:ReactNode;confirmLabel:string;cancelLabel?:string;confirmDisabled?:boolean;pending?:boolean;danger?:boolean;error?:string;onConfirm:()=>void;onClose:()=>void}

export function ConfirmDialog({title,message,className,icon,children,confirmLabel,cancelLabel='ยกเลิก',confirmDisabled=false,pending=false,danger=false,error,onConfirm,onClose}:ConfirmDialogProps){
  const id=useId()
  const cancelRef=useRef<HTMLButtonElement>(null)
  const dialogRef=useRef<HTMLElement>(null)
  useEffect(()=>{const opener=document.activeElement;return()=>{if(opener instanceof HTMLElement&&opener.isConnected)opener.focus()}},[])
  const trapFocus=(event:ReactKeyboardEvent)=>{if(event.key!=='Tab')return;const items=Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),textarea,input,select,a[href]')??[]).filter((item)=>item.offsetParent!==null);if(!items.length)return;const first=items[0]!;const last=items[items.length-1]!;if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}
  useEffect(()=>{cancelRef.current?.focus()},[])
  useEffect(()=>{const close=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!pending)onClose()};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close)},[onClose,pending])
  return <div className="confirm-dialog-backdrop" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget&&!pending)onClose()}}><section ref={dialogRef} onKeyDown={trapFocus} className={className ? `confirm-dialog ${className}` : "confirm-dialog"} role="alertdialog" aria-modal="true" aria-labelledby={id+"-title"} aria-describedby={id+"-message"}><header><h2 id={id+"-title"}>{title}</h2><button type="button" aria-label="ปิด" disabled={pending} onClick={onClose}>×</button></header>{icon}<div id={id+"-message"}><p>{message}</p>{children}</div>{error&&<p className="confirm-dialog-error" role="alert">{error}</p>}<footer><button ref={cancelRef} type="button" disabled={pending} onClick={onClose}>{cancelLabel}</button><button className={danger?'danger':''} type="button" disabled={pending||confirmDisabled} onClick={onConfirm}>{pending?'กำลังดำเนินการ…':confirmLabel}</button></footer></section></div>
}
