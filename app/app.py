#!/usr/bin/env python3
import os
from flask import Flask, jsonify, request, render_template
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
# Use an absolute path for the SQLite database to ensure write access.
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///' + os.path.join(basedir, 'database.db'))
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

# --- Models ---
class Project(db.Model):
    __tablename__ = 'projects'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    address = db.Column(db.Text)
    created_at = db.Column(db.DateTime, server_default=db.func.now())
    windows = db.relationship('Window', backref='project', cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'address': self.address,
            'created_at': self.created_at.isoformat(),
            'window_count': len(self.windows)
        }

class Window(db.Model):
    __tablename__ = 'windows'
    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id'), nullable=False)
    name = db.Column(db.String(200), nullable=False)
    width = db.Column(db.Float, nullable=False)
    height = db.Column(db.Float, nullable=False)
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    def to_dict(self):
        return {
            'id': self.id,
            'project_id': self.project_id,
            'name': self.name,
            'width': self.width,
            'height': self.height,
            'notes': self.notes,
            'created_at': self.created_at.isoformat()
        }

with app.app_context():
    db.create_all()

# --- Routes ---
@app.route('/')
def index():
    return render_template('index.html')

# -- Project API --
@app.route('/api/projects', methods=['GET'])
def get_projects():
    projects = Project.query.order_by(Project.created_at.desc()).all()
    return jsonify([p.to_dict() for p in projects])

@app.route('/api/projects', methods=['POST'])
def create_project():
    data = request.json
    project = Project(name=data['name'], address=data.get('address'))
    db.session.add(project)
    db.session.commit()
    return jsonify(project.to_dict()), 201

@app.route('/api/projects/<int:project_id>', methods=['GET'])
def get_project(project_id):
    project = Project.query.get_or_404(project_id)
    return jsonify(project.to_dict())


@app.route('/api/projects/<int:project_id>', methods=['DELETE'])
def delete_project(project_id):
    project = Project.query.get_or_404(project_id)
    db.session.delete(project)
    db.session.commit()
    return jsonify({'message': 'Project deleted'})

# -- Window API --
@app.route('/api/projects/<int:project_id>/windows', methods=['GET'])
def get_windows_for_project(project_id):
    project = Project.query.get_or_404(project_id)
    windows = sorted(project.windows, key=lambda w: w.created_at, reverse=True)
    return jsonify([w.to_dict() for w in windows])


@app.route('/api/windows', methods=['POST'])
def create_window():
    data = request.json
    window = Window(
        project_id=data['project_id'],
        name=data['name'],
        width=data['width'],
        height=data['height'],
        notes=data.get('notes')
    )
    db.session.add(window)
    db.session.commit()
    return jsonify(window.to_dict()), 201

@app.route('/api/windows/<int:window_id>', methods=['PUT'])
def update_window(window_id):
    window = Window.query.get_or_404(window_id)
    data = request.json
    window.name = data.get('name', window.name)
    window.width = data.get('width', window.width)
    window.height = data.get('height', window.height)
    window.notes = data.get('notes', window.notes)
    db.session.commit()
    return jsonify(window.to_dict())


@app.route('/api/windows/<int:window_id>', methods=['DELETE'])
def delete_window(window_id):
    window = Window.query.get_or_404(window_id)
    db.session.delete(window)
    db.session.commit()
    return jsonify({'message': 'Window deleted'})

if __name__ == '__main__':
    app.run(debug=True)
