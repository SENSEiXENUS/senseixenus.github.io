---
title: "Learning Assembly(x86-64)"
date: 2027-01-01T12:54:05+01:00
updated: 2027-01-01T12:54:05+01:00
categories:
  - "Notes"
  - "Android"
tags:
  - "Android"
  - "Low Level"
  - "ASM"
cover: /images/covers/notes.svg
permalink: posts/Notes/Android/Low-Level/ASM.html
layout: post
---

---------

### Learning Assembly(x86-64)

----------

- Syscall-:

```x86asm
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

- Call stack with `call` and `ret`-:

```x86asm
;#---------------------
;#  GNU Assembler file
;#  Function calls demo
;#---------------------
.intel_syntax noprefix
.global _start
.text

_start:
call print_hello
jmp return_exit 
# exit

return_exit:
jmp exit

exit:
mov rax, 60
xor rdi, rdi
syscall

print_hello:
mov rax, 1
mov rdi, 1
lea rsi, [s1]
lea rdx, [s1_len]
syscall
call print_hello2
nop
ret

print_hello2:
mov rax, 1
mov rdi, 1
lea rsi, [s2]
lea rdx, [s2_len]
syscall
ret

.data 
s1: .ascii "Hello, World\n"
s1_len = . - s1

s2: .ascii "Welcome Baby"
s2_len = . - s2
```

- Using `cmp` for loop-:

```x86asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:

mov rax, 0

compare:
cmp rax, 200
jge exit
inc rax
jmp compare

print:
mov rax, 1
mov rdi, 1
lea rsi, [s1]
lea rdx, [s1_len]
syscall
call exit
nop


exit:
 int3
 mov rax, 60
 xor rdi, rdi
 syscall

.data
s1: .ascii "This is 3"
s1_len = . - s1
```

- Compound Condition covers logical statements having two or more statements:

```x86asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:

mov rax, 3

cmp rax, 3
jle exit 
cmp rax, 5
je exit

/*mov rax, 0

compare:
cmp rax, 200
jge exit
inc rax
jmp compare*/

print:
mov rax, 1
mov rdi, 1
lea rsi, [s1]
lea rdx, [s1_len]
syscall
call exit
nop


exit:
 int3
 mov rax, 60
 xor rdi, rdi
 syscall

.data
s1: .ascii "This is 3"
s1_len = . - s1
```

- Passing arguments in a function, the convention is the `System V ABI`-:

```x86asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:

lea rdi, [s2]
call _strlen

exit:
mov rax, 60
xor rdi, rdi
syscall

_strlen:
  mov rax,rdi
loop:
 mov bl, [rax]
 cmp bl, 0
 je _strlen_exit
 inc rbx
 inc rax
 jmp loop
_strlen_exit:
 mov rax, rbx
 ret

.data
s1: .asciz "hello world"
s2: .asciz "Welcome\0bObetches"
s3: .string "Hello Blucher"
```

- Writing your printf statement-:

```x86asm
#Using strlen to count a string
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:

#Writing to terminal
_print:

lea rax, [s1]
call _strlen
mov rdx, rax

mov rax, 1
mov rdi, 1
lea rsi, [s1]
syscall

_strlen:
mov rdi, rax

count:
 mov bl, [rdi]
 cmp bl, 0
 je _strlen_exit
 inc rcx
 inc rdi
 jmp  count

_strlen_exit:
 mov rax, rcx
 ret

.data
s1: .asciz "hello world"
s1_len =  . - s1
```

- Final-:

```x86asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:
lea rdi, [s1]
call _print

lea rdi, [s2]
call _print

_exit:
 mov rax, 60
 xor rdi, 0
 syscall
#Writing to terminal

_print:
push rdi
call _strlen
pop rdi

mov rdx, rax
mov rsi, rdi
mov rax, 1
mov rdi, 1
syscall
ret

_strlen:
xor rcx, rcx
count:
 mov bl, [rdi]
 cmp bl, 0
 je _strlen_exit
 inc rdi
 inc rcx
 jmp count
_strlen_exit:
 mov rdi, 0
 mov rax, rcx
 ret

.data
s1: .asciz "hello world\n"
s1_len =  . - s1
s2: .asciz "Sensei Slaps"
```

- Multiply wirh `mul` and `imul`, `rax` is the implicit value in `mul` as it requires only a register and forces it to hold the result. `imul` allows two registers as seen below.

```x86asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:

mov rax, 3
mov rbx, 2
mov rdx, 10

mul rdx
imul rdx,rbx
```

- While dividing with `div`, `rdx` holds the remainder, the register holds the divisor and `rax` holds the value to be divided.

```x86asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:

xor rdx, rdx
mov rax, 3
mov rbx, 2
div rbx
```

- Converting to string from integer

```x86asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:
lea rsi, [buf + 32]
mov rdi, 5555
push rdi
call _itob
mov rdi, rax
call _print_string

lea rsi, [buf + 32]
pop rdi
call _itoa
mov rdi, rax
call _print_string
call exit

_itoa:
mov rbx, 10
mov rax, rdi
lea rdi, [rsi]
mov byte ptr [rdi], 0
dec rdi
mov byte ptr [rdi],'\n'

_divide_bytes:
  xor rdx, rdx
  dec rdi
  div rbx
  add rdx, '0'
  mov [rdi], dl
  cmp rax, 0
  jne _divide_bytes
  mov rax, rdi
  ret

_itob:
mov rbx, 2
mov rax, rdi
lea rdi, [rsi]
mov byte ptr [rdi], 0x0
dec rdi
mov byte ptr [rdi],'\n'

_divide_bytes_itob:
  xor rdx, rdx
  dec rdi
  div rbx
  add rdx, '0'
  mov [rdi], dl
  cmp rax, 0
  jne _divide_bytes
  mov rax, rdi
  ret
  
exit:
mov rax, 60
xor rdi, rdi
syscall
ret

_print_string:
mov rsi, rdi
push rdi
call _string_len
pop rdi
mov rdx, rax
mov rax, 1
mov rdi, 1
syscall
ret

_string_len:

loop_string:
mov bl, [rdi]
cmp bl, 0
je _string_exit
inc rcx
inc rdi
jmp loop_string

_string_exit:
mov rax, rcx
ret

.data
buf: .skip 1024
```

- Reading from commandline-:

```x86asm
;#---------------------
;#  GNU Assembler file
;#  Function calls demo
;#---------------------
.intel_syntax noprefix
.global _start
.text


_start:
call _input
call _print
call _input
call _print
call _exit

_input:
mov rax,0
mov rdi, 0 
lea rsi, [buf]
mov rdx, 4096
syscall
ret

_print:

mov byte ptr [rsi + rax], '\n'
lea rdx, [rax + 1]
mov rax, 1
mov rdi, 1
lea rsi, [buf]
syscall
ret

_exit:
mov rax, 60
xor rdi, rdi
syscall
ret

.data
buf: .skip 4096
```

- Assembly implementation for array-:

```x86asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:
lea rsp, [buf]
lea rsi, [buf]
mov eax, 0x1234567890
loop:
mov [rsi], eax
inc eax
add rsi, 4
jmp loop

.data
buf: .asciz, "hello world"
```

- Array implementation-:

```x86asm
#---------------------
;#  GNU Assembler file
;#  Syscall Hello World
;#---------------------
.intel_syntax noprefix
.global _start
.text
_start:
lea rsp, [array]
lea rsi, [array]
mov eax, 0xdeadbeef

loop:
mov [rsi], eax
add eax,1
add rsi, 4
jmp loop

.data
array: .skip 1024
```

- Dealing with index, you have to increase the index location in `rsi` e.g

```x86asm
mov eax, [rsi + 3 * 4]
```


------------

### ASM

------------

- How are files stored-:

```x86asm
/* How are files stored*/
/*
data.asm	Stores all data (strings, numbers, variables)
main.asm	Stores all code (instructions, logic, flow)
*/ 
```

- Section of `main.asm`-:

```x86asm
section .data	Holds data that exists in memory when the program runs	data.asm
section .text	Holds the executable instructions (code)	main.asm
global _start	Makes the entry point visible to the linker	main.asm
_start:	Label where program execution begins	main.asm
```
- Reading arguments in a stack by dereferencing e.g `mov rdi, [rdi + 8]` and accessing with `mov rdi, [rdi]`.You need to dereference rsp with an offset of 16 bytes (using [rsp+16] or [rsp+0x10]).to read the argv[1] pointer stored on the stack!
Remember: [rsp] is argc, [rsp+8] is argv[0], and [rsp+16] is argv[1].e.g

```x86asm
mov rdi, [rsp] # argc
mov rdi, [rsp+8] # argv[0]
mov rdi, [rsp+16] #argv[1]
```

- What does `pop` do?

```x86asm
#It increases the rsp by 8 bytes and moves the value into the register
.intel_syntax noprefix
.global _start

_start:
pop rdi
mov rax, 60
syscall
```
-----------------
