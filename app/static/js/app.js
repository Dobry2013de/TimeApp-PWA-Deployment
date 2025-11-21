const app = Vue.createApp({
    data() {
        return {
            projects: [],
            selectedProject: null,
            windows: [],
            newProject: {
                name: '',
                address: ''
            },
            newWindow: {
                name: '',
                width: null,
                height: null,
                notes: ''
            }
        };
    },
    methods: {
        async fetchProjects() {
            try {
                const response = await fetch('api/projects');
                this.projects = await response.json();
            } catch (error) {
                console.error('Error fetching projects:', error);
            }
        },
        async createProject() {
            try {
                const response = await fetch('api/projects', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(this.newProject)
                });
                const createdProject = await response.json();
                this.projects.unshift(createdProject);
                this.newProject.name = '';
                this.newProject.address = '';
            } catch (error) {
                console.error('Error creating project:', error);
            }
        },
        async deleteProject(projectId) {
            if (!confirm('Are you sure you want to delete this project and all its windows?')) {
                return;
            }
            try {
                await fetch(`api/projects/${projectId}`, { method: 'DELETE' });
                this.projects = this.projects.filter(p => p.id !== projectId);
                this.closeProject();
            } catch (error) {
                console.error('Error deleting project:', error);
            }
        },
        async selectProject(project) {
            this.selectedProject = project;
            await this.fetchWindows(project.id);
        },
        closeProject() {
            this.selectedProject = null;
            this.windows = [];
        },
        async fetchWindows(projectId) {
            try {
                const response = await fetch(`api/projects/${projectId}/windows`);
                this.windows = await response.json();
            } catch (error) {
                console.error('Error fetching windows:', error);
            }
        },
        async createWindow() {
            try {
                const response = await fetch('api/windows', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ...this.newWindow,
                        project_id: this.selectedProject.id
                    })
                });
                const createdWindow = await response.json();
                this.windows.unshift(createdWindow);
                this.newWindow = { name: '', width: null, height: null, notes: '' };
            } catch (error) {
                console.error('Error creating window:', error);
            }
        },
        async deleteWindow(windowId) {
             if (!confirm('Are you sure you want to delete this window?')) {
                return;
            }
            try {
                await fetch(`api/windows/${windowId}`, { method: 'DELETE' });
                this.windows = this.windows.filter(w => w.id !== windowId);
            } catch (error) {
                console.error('Error deleting window:', error);
            }
        }
    },
    mounted() {
        this.fetchProjects();
    }
});

app.mount('#app');
