import tkinter as tk
from tkinter import filedialog, messagebox
import pygame
import os
from pathlib import Path

class MusicApp:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title("Music Player")
        self.root.geometry("400x300")
        
        pygame.mixer.init()
        self.current_song = None
        self.is_playing = False
        self.is_paused = False
        
        self.setup_ui()
    
    def setup_ui(self):
        # Song info
        self.song_label = tk.Label(self.root, text="No song selected", wraplength=350)
        self.song_label.pack(pady=10)
        
        # Control buttons
        button_frame = tk.Frame(self.root)
        button_frame.pack(pady=20)
        
        tk.Button(button_frame, text="Select Song", command=self.select_song).pack(side=tk.LEFT, padx=5)
        tk.Button(button_frame, text="Play", command=self.play_song).pack(side=tk.LEFT, padx=5)
        tk.Button(button_frame, text="Pause", command=self.pause_song).pack(side=tk.LEFT, padx=5)
        tk.Button(button_frame, text="Stop", command=self.stop_song).pack(side=tk.LEFT, padx=5)
        
        # Volume control
        volume_frame = tk.Frame(self.root)
        volume_frame.pack(pady=20)
        
        tk.Label(volume_frame, text="Volume:").pack(side=tk.LEFT)
        self.volume_scale = tk.Scale(volume_frame, from_=0, to=100, orient=tk.HORIZONTAL, command=self.set_volume)
        self.volume_scale.set(70)
        self.volume_scale.pack(side=tk.LEFT, padx=10)
    
    def select_song(self):
        file_path = filedialog.askopenfilename(
            title="Select Music File",
            filetypes=[("Audio Files", "*.mp3 *.wav *.ogg")]
        )
        if file_path:
            self.current_song = file_path
            song_name = Path(file_path).name
            self.song_label.config(text=f"Selected: {song_name}")
    
    def play_song(self):
        if not self.current_song:
            messagebox.showwarning("Warning", "Please select a song first!")
            return
        
        try:
            if self.is_paused:
                pygame.mixer.music.unpause()
                self.is_paused = False
            else:
                pygame.mixer.music.load(self.current_song)
                pygame.mixer.music.play()
            self.is_playing = True
        except pygame.error as e:
            messagebox.showerror("Error", f"Could not play song: {e}")
    
    def pause_song(self):
        if self.is_playing:
            pygame.mixer.music.pause()
            self.is_paused = True
    
    def stop_song(self):
        pygame.mixer.music.stop()
        self.is_playing = False
        self.is_paused = False
    
    def set_volume(self, val):
        volume = int(val) / 100
        pygame.mixer.music.set_volume(volume)
    
    def run(self):
        self.root.mainloop()

if __name__ == "__main__":
    app = MusicApp()
    app.run()