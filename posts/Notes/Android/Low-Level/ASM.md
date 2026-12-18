---------

### Learning Assembly(x86-64)

----------

- Syscall-:

```asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:
#Syscall write 
mov rax, 1
mov rdi, 1
lea rsi, [hellostring]
lea rdx, [hellolen]
syscall

#exit
mov rax, 60
mov rdi, 2
syscall

.data
hellostring:  .ascii "Hello, World"
hellolen: . - hellostring
```
