# Contributing to LaundryFlow-SA

Thank you for your interest in contributing to LaundryFlow-SA! This document provides guidelines and instructions for contributing to our project.

## Code of Conduct

Please note that this project is released with a [Contributor Code of Conduct](CODE_OF_CONDUCT.md). By participating in this project, you agree to abide by its terms.

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Git

### Development Setup

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/LaundryFlow-SA.git
   cd LaundryFlow-SA
   ```

3. Create a feature branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```

4. Install dependencies:
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

5. Set up environment variables:
   - Copy `.env.example` to `.env` in both `backend` and `frontend` directories
   - Fill in the required values

6. Start development servers:
   ```bash
   # Backend (from backend directory)
   npm run dev
   
   # Frontend (from frontend directory)
   npm run dev
   ```

## Making Changes

### Branch Naming Convention
- `feature/description` - for new features
- `fix/description` - for bug fixes
- `docs/description` - for documentation
- `refactor/description` - for code refactoring
- `test/description` - for tests

### Commit Messages
Follow these guidelines:
- Use the imperative mood ("add feature" not "added feature")
- Limit the first line to 72 characters or less
- Reference issues and pull requests liberally after the first line

Example:
```
Add user authentication endpoint

Implement JWT-based authentication for API endpoints.
Closes #123
```

### Code Style
- Follow the existing code style in the project
- Use ESLint and Prettier configurations provided
- Run linters before committing:
  ```bash
  npm run lint
  npm run format
  ```

## Testing

- Write tests for new features
- Ensure all tests pass before submitting a PR
- Maintain or improve code coverage

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## Submitting Changes

### Pull Request Process

1. Update documentation for any new features or API changes
2. Add or update tests as needed
3. Ensure all tests pass and code is properly formatted
4. Submit a pull request with a clear description of your changes

### PR Description Template
Use the provided [PULL_REQUEST_TEMPLATE.md](.github/PULL_REQUEST_TEMPLATE.md) when creating a PR.

## Reporting Issues

### Bug Reports
Use the [Bug Report](https://github.com/YOUR_ORG/LaundryFlow-SA/issues/new?template=bug_report.md) template and include:
- Clear description of the issue
- Steps to reproduce
- Expected vs actual behavior
- Screenshots if applicable
- Environment information

### Feature Requests
Use the [Feature Request](https://github.com/YOUR_ORG/LaundryFlow-SA/issues/new?template=feature_request.md) template and include:
- Clear description of the feature
- Use case and motivation
- Proposed solution
- Alternative solutions

## Project Structure

```
LaundryFlow-SA/
├── backend/          # Node.js/Express API
├── frontend/         # Next.js React application
├── bot/              # Chatbot service
├── prisma/           # Database schema and migrations
└── docs/             # Documentation
```

## Questions or Need Help?

- Check existing [Issues](https://github.com/YOUR_ORG/LaundryFlow-SA/issues)
- Review [Documentation](./README.md)
- Create a new discussion or issue

## License

By contributing to LaundryFlow-SA, you agree that your contributions will be licensed under its MIT License.

## Recognition

Contributors will be recognized in:
- Project README
- Release notes
- Contributors page

Thank you for contributing! 🎉
